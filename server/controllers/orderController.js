import crypto from 'crypto'
import mongoose from 'mongoose'
import { validateAddress } from '../utils/address.js'
import Cart from '../models/Cart.js'
import Order from '../models/Order.js'
import asyncHandler from '../utils/asyncHandler.js'
import { quote, reserve, restore, requireValid } from '../utils/quote.js'

const formatPaymentMethod = (paymentMethod) => {
  if (!paymentMethod) return 'Cash on Delivery'
  if (typeof paymentMethod === 'string') return paymentMethod.trim().slice(0, 60) || 'Cash on Delivery'
  if (typeof paymentMethod === 'object') {
    return String(paymentMethod.label || paymentMethod.type || 'Cash on Delivery').trim().slice(0, 60)
  }
  return String(paymentMethod).trim().slice(0, 60)
}

export const createOrder = asyncHandler(async (req, res) => {
  const { items, address, paymentMethod, paymentInfo, payment, razorpayOrderId, razorpayPaymentId } = req.body
  const method = formatPaymentMethod(paymentMethod)
  requireValid(!/razorpay/i.test(method) && !paymentInfo && !payment && !razorpayOrderId && !razorpayPaymentId,
    'Use the payment checkout to confirm online orders')
  const cleanAddress = validateAddress(address)
  requireValid(cleanAddress, 'Invalid shipping address')
  const { items: orderItems, counts, pricing } = await quote(items)
  await reserve(counts)
  let order
  try {
    order = await Order.create({
      user: req.user._id,
      items: orderItems,
      address: cleanAddress,
      payment: { method },
      ...pricing,
      paymentMethod: method,
      paymentStatus: 'Pending',
      statusTimeline: [{ status: 'Pending', updatedAt: new Date() }],
      orderId: 'ORD-' + crypto.randomBytes(8).toString('hex').toUpperCase()
    })
  } catch (error) {
    await restore(counts)
    throw error
  }
  await Cart.updateOne({ user: req.user._id }, { items: [] })
  res.status(201).json({ success: true, message: 'Order placed successfully', order, pricing })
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
