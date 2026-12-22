import Razorpay from 'razorpay'
import crypto from 'node:crypto'
import PaymentIntent from '../models/PaymentIntent.js'
import asyncHandler from '../utils/asyncHandler.js'
import { startCheckout, reconcileCapture, releaseReservation } from '../utils/payment.js'
import { requireValid } from '../utils/quote.js'

function gatewayFor(req) {
  if (process.env.NODE_ENV === 'test' && req.app.locals.testGateway) return req.app.locals.testGateway
  const { RAZORPAY_KEY_ID: key_id, RAZORPAY_KEY_SECRET: key_secret } = process.env
  requireValid(key_id?.startsWith('rzp_test_') && key_secret && process.env.RAZORPAY_WEBHOOK_SECRET,
    'Razorpay test mode is unavailable. Please choose a demo payment method.', 503)
  return new Razorpay({ key_id, key_secret })
}

function checkSignature(body, received, secret) {
  requireValid(secret && typeof received === 'string' && /^[a-f0-9]{64}$/i.test(received), 'Invalid signature')
  const expected = crypto.createHmac('sha256', secret).update(body).digest()
  requireValid(crypto.timingSafeEqual(expected, Buffer.from(received, 'hex')), 'Invalid signature')
}

export const createOrder = asyncHandler(async (req, res) => {
  const intent = await startCheckout(req.user._id, req.body, gatewayFor(req))
  res.json({
    success: true, key: process.env.RAZORPAY_KEY_ID,
    order: { id: intent.gatewayId, amount: intent.amount, currency: intent.currency }
  })
})

async function ownedIntent(req) {
  const gatewayId = req.body.razorpay_order_id
  requireValid(typeof gatewayId === 'string' && gatewayId, 'Missing order ID')
  const intent = await PaymentIntent.findOne({ user: req.user._id, gatewayId })
  requireValid(intent, 'Checkout not found', 404)
  return intent
}

export const cancelPayment = asyncHandler(async (req, res) => {
  const intent = await ownedIntent(req)
  await releaseReservation(intent._id)
  res.json({ success: true })
})

export const verifyPayment = asyncHandler(async (req, res) => {
  const intent = await ownedIntent(req)
  const { razorpay_payment_id: id, razorpay_signature: signature } = req.body
  requireValid(typeof id === 'string' && /^pay_[a-z0-9_]+$/i.test(id), 'Invalid payment ID')
  checkSignature(intent.gatewayId + '|' + id, signature, process.env.RAZORPAY_KEY_SECRET)
  const payment = await gatewayFor(req).payments.fetch(id)
  requireValid(payment.id === id && payment.order_id === intent.gatewayId, 'Gateway payment mismatch', 409)
  const orderId = await reconcileCapture(payment)
  res.json({ success: true, orderId })
})

// Register before express.json(). Razorpay signs the unmodified request bytes.
export const paymentWebhook = asyncHandler(async (req, res) => {
  requireValid(Buffer.isBuffer(req.body), 'Expected JSON')
  checkSignature(req.body, req.get('x-razorpay-signature'), process.env.RAZORPAY_WEBHOOK_SECRET)
  const event = JSON.parse(req.body.toString('utf8'))
  if (event.event === 'payment.captured') {
    const payment = event.payload?.payment?.entity
    requireValid(typeof payment?.order_id === 'string', 'Missing order')
    if (await PaymentIntent.exists({ gatewayId: payment.order_id })) await reconcileCapture(payment)
  }
  res.sendStatus(200)
})
