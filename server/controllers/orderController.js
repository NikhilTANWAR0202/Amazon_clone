import crypto from 'crypto'
import mongoose from 'mongoose'
import Cart from '../models/Cart.js'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import asyncHandler from '../utils/asyncHandler.js'

const GST_RATE = 0.18
const FREE_SHIPPING_THRESHOLD = 999
const FLAT_SHIPPING_FEE = 49
const MAX_QTY_PER_ITEM = 50

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100

const formatPaymentMethod = (paymentMethod) => {
  if (!paymentMethod) return 'Cash on Delivery'
  if (typeof paymentMethod === 'string') return paymentMethod.trim().slice(0, 60) || 'Cash on Delivery'
  if (typeof paymentMethod === 'object') {
    return String(paymentMethod.label || paymentMethod.type || 'Cash on Delivery').trim().slice(0, 60)
  }
  return String(paymentMethod).trim().slice(0, 60)
}

const extractMergedItems = (items) => {
  if (!Array.isArray(items) || items.length === 0) return null
  const merged = new Map()
  for (const item of items) {
    if (!item || typeof item !== 'object') return null
    const productId = String(item.productId ?? item.id ?? item._id ?? '').trim()
    const quantity = Number(item.quantity ?? item.qty ?? item.qtyOrdered ?? 1)
    if (!mongoose.Types.ObjectId.isValid(productId)) return null
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > MAX_QTY_PER_ITEM) return null
    const nextQty = (merged.get(productId) || 0) + quantity
    if (nextQty > MAX_QTY_PER_ITEM) return null
    merged.set(productId, nextQty)
  }
  return Array.from(merged.entries()).map(([productId, quantity]) => ({ productId, quantity }))
}

const validateAddress = (address) => {
  if (!address || typeof address !== 'object') return null
  const requiredFields = ['fullName', 'addressLine1', 'city', 'state', 'zip', 'phone']
  for (const field of requiredFields) {
    if (typeof address[field] !== 'string' || !address[field].trim()) return null
  }
  return {
    fullName: address.fullName.trim().slice(0, 120),
    addressLine1: address.addressLine1.trim().slice(0, 200),
    addressLine2: typeof address.addressLine2 === 'string' ? address.addressLine2.trim().slice(0, 200) : '',
    city: address.city.trim().slice(0, 80),
    state: address.state.trim().slice(0, 80),
    zip: address.zip.trim().slice(0, 20),
    phone: address.phone.trim().slice(0, 25)
  }
}

const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!secret || secret.includes('placeholder') || !orderId || !paymentId || !signature) {
    return false
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(String(signature), 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export const createOrder = asyncHandler(async (req, res) => {
  const { items, address, payment, paymentInfo, paymentMethod, razorpayOrderId, razorpayPaymentId } = req.body

  const requestedItems = extractMergedItems(items)
  if (!requestedItems) {
    return res.status(400).json({ success: false, message: 'Invalid order items or quantities' })
  }

  const cleanAddress = validateAddress(address)
  if (!cleanAddress) {
    return res.status(400).json({ success: false, message: 'Invalid shipping address' })
  }

  // Fetch canonical products from MongoDB — NEVER trust client prices, GST, shipping, or totals
  const productIds = requestedItems.map((i) => i.productId)
  const products = await Product.find({ _id: { $in: productIds } })
  if (products.length !== requestedItems.length) {
    return res.status(400).json({ success: false, message: 'One or more products in the order are unavailable' })
  }
  const productMap = new Map(products.map((p) => [String(p._id), p]))

  // Atomically decrement inventory with conditional stock check + rollback on failure
  const decremented = []
  const orderItems = []
  try {
    for (const reqItem of requestedItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: reqItem.productId, stock: { $gte: reqItem.quantity } },
        { $inc: { stock: -reqItem.quantity } },
        { returnDocument: 'after' }
      )
      if (!updated) {
        const ref = productMap.get(reqItem.productId)
        throw Object.assign(new Error(`Insufficient stock for ${ref?.title || ref?.name || 'selected item'}`), {
          statusCode: 400
        })
      }
      decremented.push({ productId: reqItem.productId, quantity: reqItem.quantity })
      orderItems.push({
        productId: String(updated._id),
        title: updated.title || updated.name,
        price: updated.price,
        quantity: reqItem.quantity,
        image: updated.image || updated.images?.[0] || updated.thumbnail || ''
      })
    }
  } catch (stockErr) {
    // Rollback any already-decremented items
    await Promise.all(
      decremented.map((d) =>
        Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity } }).catch(() => null)
      )
    )
    return res.status(stockErr.statusCode || 400).json({ success: false, message: stockErr.message })
  }

  const subtotal = round2(orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0))
  const gst = round2(subtotal * GST_RATE)
  const shippingCost = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE
  const discount = 0
  const total = round2(subtotal + gst + shippingCost - discount)

  const paymentMethodString = formatPaymentMethod(paymentMethod)
  const rzOrderId = paymentInfo?.orderId || payment?.razorpayOrderId || razorpayOrderId
  const rzPaymentId = paymentInfo?.paymentId || payment?.razorpayPaymentId || razorpayPaymentId
  const rzSignature = paymentInfo?.signature || payment?.razorpaySignature

  // Only mark Paid when Razorpay HMAC signature verifies server-side
  const isVerifiedRazorpay = verifyRazorpaySignature({
    orderId: rzOrderId,
    paymentId: rzPaymentId,
    signature: rzSignature
  })
  const verifiedPaymentStatus = isVerifiedRazorpay ? 'Paid' : 'Pending'

  const computedPaymentInfo = isVerifiedRazorpay
    ? {
        paymentId: rzPaymentId,
        orderId: rzOrderId,
        signature: rzSignature,
        method: 'Razorpay',
        status: 'Paid'
      }
    : undefined

  const orderId = `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`

  let order
  try {
    order = await Order.create({
      user: req.user._id,
      items: orderItems,
      address: cleanAddress,
      payment: isVerifiedRazorpay ? { method: 'Razorpay', verified: true } : { method: paymentMethodString },
      paymentInfo: computedPaymentInfo,
      shippingCost,
      gst,
      discount,
      total,
      paymentMethod: paymentMethodString,
      paymentStatus: verifiedPaymentStatus,
      status: 'Pending',
      statusTimeline: [{ status: 'Pending', updatedAt: new Date() }],
      razorpayOrderId: isVerifiedRazorpay ? rzOrderId : undefined,
      razorpayPaymentId: isVerifiedRazorpay ? rzPaymentId : undefined,
      orderId
    })
  } catch (createErr) {
    await Promise.all(
      decremented.map((d) =>
        Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity } }).catch(() => null)
      )
    )
    throw createErr
  }

  await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] }, { returnDocument: 'after' })

  res.status(201).json({
    success: true,
    message: 'Order placed successfully',
    order,
    pricing: { subtotal, gst, shippingCost, discount, total }
  })
})

export const getOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort('-createdAt')
  res.json({ success: true, orders })
})

export const getOrderById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid order ID' })
  }
  const order = await Order.findById(req.params.id)
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' })
  if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not allowed' })
  }
  res.json({ success: true, order })
})

export const requestOrderReturn = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid order ID' })
  }
  const { reason } = req.body
  const order = await Order.findById(req.params.id)
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' })
  if (String(order.user) !== String(req.user._id)) {
    return res.status(403).json({ success: false, message: 'Not allowed' })
  }
  if (order.status !== 'Delivered') {
    return res.status(400).json({ success: false, message: 'Return is only available for delivered orders' })
  }
  if (order.returnStatus && order.returnStatus !== 'NotRequested') {
    return res.status(400).json({ success: false, message: 'Return has already been requested for this order' })
  }
  if (!reason || typeof reason !== 'string' || reason.trim().length < 10) {
    return res.status(400).json({ success: false, message: 'Please provide a return reason of at least 10 characters' })
  }

  order.returnStatus = 'Requested'
  order.returnReason = reason.trim().slice(0, 500)
  order.returnRequestedAt = new Date()
  order.returnUpdatedAt = new Date()
  await order.save()

  res.json({ success: true, message: 'Return request submitted successfully', order })
})

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { status } = req.body
  const allowedStatuses = ['Pending', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled']

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: 'Invalid order ID' })
  }
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid order status' })
  }

  const order = await Order.findById(id)
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' })

  order.status = status
  order.statusTimeline = order.statusTimeline || []
  order.statusTimeline.push({ status, updatedAt: new Date() })
  await order.save()

  res.json({ success: true, order })
})
