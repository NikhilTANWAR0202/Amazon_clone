import mongoose from 'mongoose'

const cartItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  finish: { type: String, default: '' },
  title: String,
  price: Number,
  image: String,
  qty: { type: Number, default: 1, min: 1 },
  stock: { type: Number, default: 0 }
}, { _id: false })

const cartSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  lastMergeId: String,
  items: [cartItemSchema],
  updatedAt: { type: Date, default: Date.now }
}, { optimisticConcurrency: true })

export default mongoose.model('Cart', cartSchema)
