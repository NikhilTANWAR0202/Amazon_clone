import mongoose from 'mongoose'
import Order from '../models/Order.js'
import Cart from '../models/Cart.js'
import PaymentIntent from '../models/PaymentIntent.js'
import Product from '../models/Product.js'
import { quote, reserve, restore, requireValid } from './quote.js'
import { validateAddress } from './address.js'

export async function startCheckout(user, body, gateway) {
  const { items, checkoutId } = body
  const address = validateAddress(body.address)
  requireValid(address && typeof checkoutId === 'string' && /^[a-z0-9-]{16,64}$/i.test(checkoutId), 'Invalid checkout or address')
  const previous = await PaymentIntent.findOne({ user, checkoutId })
  if (previous) {
    const sameItems = Array.isArray(items) && previous.items.length === items.length &&
      previous.items.every((line, index) => {
        const incoming = items[index]
        return incoming?.productId === line.productId && (incoming.finish || '') === line.finish &&
          incoming.quantity === line.quantity
      })
    requireValid(previous.amount === body.expectedPaise && sameItems &&
      Object.keys(address).every(field => address[field] === previous.address[field]),
      'This checkout belongs to another quote.', 409)
    requireValid(previous.state === 'reserved' && previous.gatewayId && previous.expiresAt > new Date(),
      'Check your orders before starting a new checkout.', 409)
    return previous
  }
  const intent = await mongoose.connection.transaction(async session => {
    const snapshot = await quote(items, session)
    const amount = Math.round(snapshot.pricing.total * 100)
    requireValid(Number.isSafeInteger(amount) && amount > 0 && amount === body.expectedPaise,
      'Your total has changed. Please review your bag.', 409)
    await reserve(snapshot.counts, session)
    const [created] = await PaymentIntent.create([{
      user, address, checkoutId, amount, pricing: snapshot.pricing, items: snapshot.items,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000)
    }], { session })
    return created
  })

  // Network calls stay outside retryable database transactions.
  try {
    const order = await gateway.orders.create({
      amount: intent.amount, currency: intent.currency, receipt: String(intent._id)
    })
    requireValid(order.id && Number(order.amount) === intent.amount && order.currency === intent.currency,
      'Gateway order mismatch', 502)
    intent.gatewayId = order.id
    return await intent.save()
  } catch {
    await releaseReservation(intent._id)
    throw Object.assign(new Error('Unable to open the payment gateway'), { statusCode: 502 })
  }
}

export async function releaseReservation(id) {
  return mongoose.connection.transaction(async session => {
    const intent = await PaymentIntent.findOneAndUpdate(
      { _id: id, state: 'reserved' }, { state: 'released' }, { session, returnDocument: 'after' })
    if (intent) await restore(intent.items.map(i => [i.productId, i.quantity]), session)
  })
}

export async function expireReservations() {
  const stale = await PaymentIntent.find({ state: 'reserved', expiresAt: { $lte: new Date() } }).limit(100).select('_id')
  for (const intent of stale) await releaseReservation(intent._id)
}

export async function reconcileCapture(payment) {
  requireValid(payment?.id && payment.order_id && payment.status === 'captured' && payment.captured === true,
    'Payment has not been captured. Check Orders before retrying.', 409)
  const result = await mongoose.connection.transaction(async session => {
    const intent = await PaymentIntent.findOne({ gatewayId: payment.order_id }).session(session)
    requireValid(intent && intent.amount === Number(payment.amount) && intent.currency === payment.currency,
      'The payment does not match the reserved order', 409)
    if (intent.state === 'paid') {
      requireValid(intent.paymentId === payment.id, 'This order already has a payment', 409)
      return intent.order
    }
    if (intent.state === 'review') return null
    // A late webhook may arrive after the hold was released. Never oversell.
    if (intent.state === 'released') {
      const counts = new Map()
      for (const i of intent.items) counts.set(i.productId, (counts.get(i.productId) || 0) + i.quantity)
      for (const [id, qty] of counts) {
        if (!await Product.exists({ _id: id, stock: { $gte: qty } }).session(session)) {
          intent.state = 'review'
          intent.paymentId = payment.id
          await intent.save({ session })
          return null
        }
      }
      await reserve(counts, session)
    }
    const [order] = await Order.create([{
      user: intent.user, items: intent.items, address: intent.address, ...intent.pricing,
      orderId: 'ORD-' + intent._id.toString().toUpperCase(),
      paymentStatus: 'Paid', paymentMethod: 'Razorpay',
      payment: { method: 'Razorpay', verified: true },
      paymentInfo: { paymentId: payment.id, orderId: intent.gatewayId, method: 'Razorpay', status: 'Paid' },
      razorpayOrderId: intent.gatewayId, razorpayPaymentId: payment.id,
      statusTimeline: [{ status: 'Pending' }]
    }], { session })
    intent.state = 'paid'
    intent.order = order._id
    intent.paymentId = payment.id
    await intent.save({ session })
    // Preserve new lines added in another tab while the gateway was open.
    const cart = await Cart.findOne({ user: intent.user }).session(session)
    if (cart && cart.updatedAt <= intent.createdAt) {
      cart.items = cart.items.filter(line => !intent.items.some(i =>
        i.productId === String(line.productId) && i.finish === line.finish && i.quantity === line.qty))
      await cart.save({ session })
    }
    return order._id
  })
  requireValid(result, 'Late payment requires manual review. Please do not pay again.', 409)
  return result
}
