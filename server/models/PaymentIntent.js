import mongoose from 'mongoose'

// A reserved quote is not a fulfillable order. Only a confirmed capture creates one.
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, required: true },
  checkoutId: { type: String, required: true },
  gatewayId: { type: String, unique: true, sparse: true },
  paymentId: { type: String, unique: true, sparse: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  address: { type: Object, required: true },
  pricing: { type: Object, required: true },
  items: [Object],
  order: mongoose.Schema.Types.ObjectId,
  state: { type: String, enum: ['reserved', 'released', 'paid', 'review'], default: 'reserved' },
  expiresAt: { type: Date, required: true }
}, { timestamps: true })
schema.index({ user: 1, checkoutId: 1 }, { unique: true })
schema.index({ state: 1, expiresAt: 1 })
export default mongoose.model('PaymentIntent', schema)
