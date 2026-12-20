import mongoose from 'mongoose'
import Product from '../models/Product.js'
import Review from '../models/Review.js'
import asyncHandler from '../utils/asyncHandler.js'

const recalculateProductRating = async (productId) => {
  const reviews = await Review.find({ product: productId })
  const numReviews = reviews.length
  const averageRating =
    numReviews > 0
      ? Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / numReviews) * 10) / 10
      : 0
  await Product.findByIdAndUpdate(productId, { averageRating, numReviews }, { returnDocument: 'after' })
}

export const createReview = asyncHandler(async (req, res) => {
  const { productId } = req.params
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return res.status(400).json({ message: 'Invalid product ID' })
  }
  const rating = Number(req.body.rating)
  const comment = typeof req.body.comment === 'string' ? req.body.comment.trim().slice(0, 1000) : ''
  const userId = req.user._id

  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Rating must be between 1 and 5' })
  }

  const product = await Product.findById(productId)
  if (!product) return res.status(404).json({ message: 'Product not found' })

  const existing = await Review.findOne({ user: userId, product: productId })
  if (existing) {
    return res.status(400).json({ message: 'You have already reviewed this product' })
  }

  const review = await Review.create({ user: userId, product: productId, rating, comment })
  await recalculateProductRating(productId)

  res.status(201).json({ review })
})

export const getReviewsForProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return res.status(400).json({ message: 'Invalid product ID' })
  }
  const reviews = await Review.find({ product: productId })
    .sort('-createdAt')
    .populate('user', 'firstName lastName')

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000
  const recent = reviews.filter((r) => new Date(r.createdAt).getTime() >= thirtyDaysAgo)

  const avg = (list) =>
    list.length > 0
      ? Math.round((list.reduce((sum, r) => sum + r.rating, 0) / list.length) * 10) / 10
      : 0

  res.json({
    reviews,
    summary: {
      allTimeCount: reviews.length,
      allTimeAvg: avg(reviews),
      last30DaysCount: recent.length,
      last30DaysAvg: avg(recent)
    }
  })
})

export const updateReview = asyncHandler(async (req, res) => {
  const { id } = req.params
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid review ID' })
  const review = await Review.findById(id)
  if (!review) return res.status(404).json({ message: 'Review not found' })
  if (String(review.user) !== String(req.user._id)) return res.status(403).json({ message: 'Not allowed' })

  if (req.body.rating !== undefined) {
    const rating = Number(req.body.rating)
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' })
    }
    review.rating = rating
  }
  if (typeof req.body.comment === 'string') {
    review.comment = req.body.comment.trim().slice(0, 1000)
  }
  await review.save()
  await recalculateProductRating(review.product)
  res.json({ review })
})

export const deleteReview = asyncHandler(async (req, res) => {
  const { id } = req.params
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid review ID' })
  const review = await Review.findById(id)
  if (!review) return res.status(404).json({ message: 'Review not found' })
  if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not allowed' })
  }
  await review.deleteOne()
  await recalculateProductRating(review.product)
  res.json({ message: 'Review deleted successfully' })
})
