import mongoose from 'mongoose'

const modelVariantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    metalness: { type: Number, min: 0, max: 1, default: 0.5 },
    roughness: { type: Number, min: 0, max: 1, default: 0.35 }
  },
  { _id: false }
)

const model3dSchema = new mongoose.Schema(
  {
    modelUrl: { type: String, trim: true },
    posterUrl: { type: String, trim: true },
    label: { type: String, trim: true, default: 'Interactive 3D Concept Model' },
    scale: { type: Number, default: 8.0, min: 0.1, max: 50 },
    cameraPosition: { type: [Number], default: [0, 0.35, 3.3] },
    variants: { type: [modelVariantSchema], default: [] }
  },
  { _id: false }
)

const specificationSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true }
  },
  { _id: false }
)

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    title: { type: String, trim: true },
    brand: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, min: 0 },
    oldPrice: { type: Number, min: 0 },
    category: { type: String, required: true, trim: true },
    image: { type: String, trim: true },
    images: [{ type: String, trim: true }],
    thumbnail: { type: String, trim: true },
    rating: { type: Number, default: 4.5, min: 0, max: 5 },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    description: { type: String, required: true },
    specifications: { type: [specificationSchema], default: [] },
    discountPercentage: { type: Number, default: 0, min: 0, max: 100 },
    featured: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    model3d: { type: model3dSchema, default: undefined },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
)

productSchema.index({ category: 1 })
productSchema.index({ price: 1 })
productSchema.index({ createdAt: -1 })
productSchema.index({ isFeatured: 1 })

productSchema.pre('save', function () {
  if (this.name && !this.title) this.title = this.name
  if (this.title && !this.name) this.name = this.title
  if (this.originalPrice && !this.oldPrice) this.oldPrice = this.originalPrice
  if (this.oldPrice && !this.originalPrice) this.originalPrice = this.oldPrice
  if (this.image && !this.thumbnail) this.thumbnail = this.image
  if (this.thumbnail && !this.image) this.image = this.thumbnail
  if (typeof this.featured === 'undefined' && typeof this.isFeatured !== 'undefined') {
    this.featured = this.isFeatured
  }
  if (typeof this.isFeatured === 'undefined' && typeof this.featured !== 'undefined') {
    this.isFeatured = this.featured
  }
  if (this.oldPrice && this.oldPrice > this.price && !this.discountPercentage) {
    this.discountPercentage = Math.round(((this.oldPrice - this.price) / this.oldPrice) * 100)
  }
  this.updatedAt = new Date()
})

export default mongoose.model('Product', productSchema)
