import mongoose from 'mongoose'
import productsData from '../data/products.js'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import asyncHandler from '../utils/asyncHandler.js'
import { escapeRegex } from '../middleware/securityMiddleware.js'
import { inferCategoryFromTitle } from '../utils/categoryHelper.js'

const getImageUrl = (value, title) => {
  if (!value) return ''
  const str = String(value).trim()
  if (
    /^https?:\/\//i.test(str) ||
    str.startsWith('/uploads/') ||
    str.startsWith('/models/') ||
    str.startsWith('/studio-assets/')
  ) {
    return str
  }
  const slug = String(title || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `/studio-assets/${slug}.png`
}

const sanitizeModel3d = (raw) => {
  if (!raw || typeof raw !== 'object') return undefined
  const modelUrl = typeof raw.modelUrl === 'string' ? raw.modelUrl.trim() : ''
  if (!modelUrl) return null
  if (!modelUrl.startsWith('/models/') || !modelUrl.endsWith('.glb') || modelUrl.includes('..')) {
    return undefined
  }
  const posterUrl =
    typeof raw.posterUrl === 'string' && raw.posterUrl.trim().startsWith('/models/')
      ? raw.posterUrl.trim()
      : ''
  const variants = Array.isArray(raw.variants)
    ? raw.variants
        .filter((v) => v && typeof v.name === 'string' && typeof v.color === 'string')
        .slice(0, 8)
        .map((v) => ({
          name: v.name.trim().slice(0, 40),
          color: v.color.trim().slice(0, 30),
          metalness: Number.isFinite(Number(v.metalness)) ? Math.min(1, Math.max(0, Number(v.metalness))) : 0.5,
          roughness: Number.isFinite(Number(v.roughness)) ? Math.min(1, Math.max(0, Number(v.roughness))) : 0.35
        }))
    : []
  return {
    modelUrl,
    posterUrl,
    label: typeof raw.label === 'string' && raw.label.trim() ? raw.label.trim().slice(0, 80) : 'Interactive 3D Concept Model',
    scale: Number.isFinite(Number(raw.scale)) ? Math.min(50, Math.max(0.1, Number(raw.scale))) : 8.0,
    cameraPosition: Array.isArray(raw.cameraPosition) && raw.cameraPosition.length === 3
      ? raw.cameraPosition.map(Number)
      : [0, 0.35, 3.3],
    variants
  }
}

const normalizeNewProduct = (payload) => {
  const name = (payload.name || payload.title || '').trim()
  const title = (payload.title || payload.name || '').trim()
  const rawImage = payload.image || payload.thumbnail || (Array.isArray(payload.images) ? payload.images[0] : '')
  const image = getImageUrl(rawImage, title)
  const images = Array.isArray(payload.images) && payload.images.length
    ? payload.images.map((img) => getImageUrl(img, title)).filter(Boolean)
    : image
    ? [image]
    : []
  const price = Number(payload.price)
  const oldPrice = payload.oldPrice != null && payload.oldPrice !== '' ? Number(payload.oldPrice) : payload.originalPrice != null && payload.originalPrice !== '' ? Number(payload.originalPrice) : undefined
  const featured = Boolean(payload.featured ?? payload.isFeatured ?? false)

  const out = {
    name,
    title,
    brand: (payload.brand || 'NOVORA').trim(),
    category: (payload.category || '').trim() || inferCategoryFromTitle(title),
    price,
    oldPrice,
    originalPrice: oldPrice,
    stock: Number(payload.stock ?? 0),
    description: (payload.description || '').trim(),
    image,
    images,
    thumbnail: payload.thumbnail ? getImageUrl(payload.thumbnail, title) : image,
    featured,
    isFeatured: featured
  }

  if (payload.discountPercentage != null && payload.discountPercentage !== '') {
    out.discountPercentage = Number(payload.discountPercentage)
  } else if (oldPrice && oldPrice > price) {
    out.discountPercentage = Math.round(((oldPrice - price) / oldPrice) * 100)
  }

  if (payload.model3d) {
    const parsed = typeof payload.model3d === 'string' ? (() => { try { return JSON.parse(payload.model3d) } catch { return null } })() : payload.model3d
    const safe3d = sanitizeModel3d(parsed)
    if (safe3d) out.model3d = safe3d
  }

  return out
}

export const seedProducts = asyncHandler(async (req, res) => {
  await Product.deleteMany({})
  const normalizedProducts = productsData.map(normalizeNewProduct)
  await Product.insertMany(normalizedProducts)
  res.json({ message: 'Seeded products successfully', count: normalizedProducts.length })
})

export const getProducts = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    featured,
    has3d,
    minPrice,
    maxPrice,
    rating,
    inStock,
    sort,
    page = 1,
    limit = 40
  } = req.query

  const filter = {}

  if (category && typeof category === 'string') {
    filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, 'i')
  }
  if (featured === 'true') filter.isFeatured = true
  if (has3d === 'true') filter['model3d.modelUrl'] = { $exists: true, $ne: '' }
  if (minPrice !== undefined && minPrice !== '' && Number.isFinite(Number(minPrice))) {
    filter.price = { ...filter.price, $gte: Number(minPrice) }
  }
  if (maxPrice !== undefined && maxPrice !== '' && Number.isFinite(Number(maxPrice))) {
    filter.price = { ...filter.price, $lte: Number(maxPrice) }
  }
  if (rating !== undefined && rating !== '' && Number.isFinite(Number(rating))) {
    filter.$or = [{ averageRating: { $gte: Number(rating) } }, { rating: { $gte: Number(rating) } }]
  }
  if (inStock === 'true') filter.stock = { $gt: 0 }
  if (q && typeof q === 'string' && q.trim()) {
    const queryRegex = new RegExp(escapeRegex(q.trim().slice(0, 80)), 'i')
    const searchClause = [
      { title: queryRegex },
      { name: queryRegex },
      { brand: queryRegex },
      { category: queryRegex },
      { description: queryRegex }
    ]
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClause }]
      delete filter.$or
    } else {
      filter.$or = searchClause
    }
  }

  const pageNumber = Math.max(1, parseInt(page, 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 40))
  const skip = (pageNumber - 1) * pageSize

  const sortValue =
    sort === 'priceAsc'
      ? { price: 1 }
      : sort === 'priceDesc'
      ? { price: -1 }
      : sort === 'ratingDesc'
      ? { rating: -1, averageRating: -1 }
      : sort === 'discountDesc'
      ? { discountPercentage: -1 }
      : { createdAt: -1 }

  const [products, count, categories] = await Promise.all([
    Product.find(filter).sort(sortValue).skip(skip).limit(pageSize),
    Product.countDocuments(filter),
    Product.distinct('category')
  ])

  const totalPages = Math.max(1, Math.ceil(count / pageSize))
  res.json({ products, totalProducts: count, page: pageNumber, limit: pageSize, totalPages, categories })
})

export const getProductById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID' })
  }
  const product = await Product.findById(req.params.id)
  if (!product) return res.status(404).json({ message: 'Product not found' })
  res.json({ product })
})

export const getFeaturedShowcase = asyncHandler(async (req, res) => {
  const limit = Math.min(6, Math.max(3, parseInt(req.query.limit, 10) || 4))

  // Aggregate genuine completed/paid orders from MongoDB (never fabricate sales counts)
  const salesAgg = await Order.aggregate([
    {
      $match: {
        status: { $ne: 'Cancelled' },
        $or: [{ paymentStatus: 'Paid' }, { status: 'Delivered' }]
      }
    },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.productId',
        unitsSold: { $sum: '$items.quantity' }
      }
    },
    { $sort: { unitsSold: -1 } }
  ])

  const salesMap = new Map(salesAgg.map((row) => [String(row._id), Number(row.unitsSold || 0)]))
  const allProducts = await Product.find({}).lean()

  const toEntry = (prod, badge, unitsSold, source) => ({
    ...prod,
    id: String(prod._id),
    showcaseBadge: badge,
    unitsSold,
    showcaseSource: source
  })

  const chosen = []
  const usedIds = new Set()

  // 1. Prioritize genuine Bestsellers backed by real completed orders
  const realBestsellers = allProducts
    .filter((p) => (salesMap.get(String(p._id)) || 0) > 0)
    .sort((a, b) => (salesMap.get(String(b._id)) || 0) - (salesMap.get(String(a._id)) || 0))

  for (const prod of realBestsellers) {
    if (chosen.length >= limit) break
    const id = String(prod._id)
    chosen.push(toEntry(prod, 'Bestseller', salesMap.get(id), 'orders'))
    usedIds.add(id)
  }

  // 2. Fill remaining exhibition slots honestly with admin-curated Featured 3D products
  // Prefer distinct 3D archetypes (headphones, laptop, smartphone, smartwatch, speaker)
  const desiredArchetypes = ['headphones', 'laptop', 'smartphone', 'smartwatch', 'speaker']
  const featuredPool = allProducts.filter((p) => (p.isFeatured || p.featured) && !usedIds.has(String(p._id)))

  for (const kind of desiredArchetypes) {
    if (chosen.length >= limit) break
    const match = featuredPool.find(
      (p) => !usedIds.has(String(p._id)) && p.model3d?.modelUrl?.includes(kind)
    )
    if (match) {
      chosen.push(toEntry(match, 'Featured', 0, 'admin_featured'))
      usedIds.add(String(match._id))
    }
  }

  for (const prod of featuredPool) {
    if (chosen.length >= limit) break
    const id = String(prod._id)
    if (usedIds.has(id)) continue
    chosen.push(toEntry(prod, 'Featured', 0, 'admin_featured'))
    usedIds.add(id)
  }

  res.json({
    items: chosen,
    hasVerifiedBestsellers: realBestsellers.length > 0,
    completedOrderCount: salesAgg.length
  })
})

export const getProductsByCategory = asyncHandler(async (req, res) => {
  const category = String(req.params.category || '').trim()
  const products = await Product.find({ category: new RegExp(`^${escapeRegex(category)}$`, 'i') })
  res.json({ products })
})

export const searchProducts = asyncHandler(async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : ''
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 24))
  const filter = q
    ? {
        $or: [
          { title: new RegExp(escapeRegex(q), 'i') },
          { name: new RegExp(escapeRegex(q), 'i') },
          { brand: new RegExp(escapeRegex(q), 'i') },
          { category: new RegExp(escapeRegex(q), 'i') },
          { description: new RegExp(escapeRegex(q), 'i') }
        ]
      }
    : {}
  const products = await Product.find(filter).sort({ createdAt: -1 }).limit(limit)
  res.json({ products })
})

export const uploadProductImage = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No image file provided' })
  const localPath = `/uploads/${req.file.filename}`
  res.json({ url: localPath })
})

export const addProduct = asyncHandler(async (req, res) => {
  const payload = normalizeNewProduct(req.body)
  if (!payload.title || !payload.description || !Number.isFinite(payload.price)) {
    return res.status(400).json({ message: 'Title, description, and valid price are required' })
  }
  if (req.files && req.files.length) {
    const urls = req.files.map((f) => `/uploads/${f.filename}`)
    payload.images = urls
    payload.thumbnail = urls[0]
    payload.image = urls[0]
  } else if (req.file?.filename) {
    const url = `/uploads/${req.file.filename}`
    payload.images = [url]
    payload.thumbnail = url
    payload.image = url
  }
  const product = await Product.create(payload)
  res.status(201).json({ product })
})

export const updateProduct = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID' })
  }
  const existing = await Product.findById(req.params.id)
  if (!existing) return res.status(404).json({ message: 'Product not found' })

  const updates = {}
  const body = req.body || {}
  if (body.name || body.title) {
    const t = String(body.title || body.name).trim()
    updates.title = t
    updates.name = t
  }
  if (body.brand !== undefined) updates.brand = String(body.brand).trim()
  if (body.category !== undefined) updates.category = String(body.category).trim()
  if (body.description !== undefined) updates.description = String(body.description).trim()
  if (body.price !== undefined && body.price !== '') updates.price = Number(body.price)
  if (body.oldPrice !== undefined && body.oldPrice !== '') {
    updates.oldPrice = Number(body.oldPrice)
    updates.originalPrice = Number(body.oldPrice)
  }
  if (body.stock !== undefined && body.stock !== '') updates.stock = Number(body.stock)
  if (body.featured !== undefined || body.isFeatured !== undefined) {
    const feat = body.featured === true || body.featured === 'true' || body.isFeatured === true || body.isFeatured === 'true'
    updates.featured = feat
    updates.isFeatured = feat
  }

  const unsetFields = {}
  if (body.model3d !== undefined) {
    if (body.model3d === null || body.model3d === '' || body.model3d === 'null') {
      unsetFields.model3d = 1
    } else {
      const parsed = typeof body.model3d === 'string' ? (() => { try { return JSON.parse(body.model3d) } catch { return null } })() : body.model3d
      const safe3d = sanitizeModel3d(parsed)
      if (safe3d === null) unsetFields.model3d = 1
      else if (safe3d) updates.model3d = safe3d
    }
  }

  if (req.files && req.files.length) {
    const urls = req.files.map((f) => `/uploads/${f.filename}`)
    updates.images = urls
    updates.thumbnail = urls[0]
    updates.image = urls[0]
  } else if (req.file?.filename) {
    const url = `/uploads/${req.file.filename}`
    updates.images = [url]
    updates.thumbnail = url
    updates.image = url
  } else if (typeof body.image === 'string' && body.image.trim()) {
    const img = getImageUrl(body.image.trim(), updates.title || existing.title)
    updates.image = img
    updates.thumbnail = img
    updates.images = [img]
  } else if (Array.isArray(body.images) && body.images.length && typeof body.images[0] === 'string' && body.images[0].trim()) {
    const imgs = body.images.map((u) => getImageUrl(u, updates.title || existing.title)).filter(Boolean)
    if (imgs.length) {
      updates.images = imgs
      updates.image = imgs[0]
      updates.thumbnail = imgs[0]
    }
  }

  updates.updatedAt = new Date()
  const updateDoc = Object.keys(unsetFields).length
    ? { $set: updates, $unset: unsetFields }
    : { $set: updates }
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    updateDoc,
    { returnDocument: 'after', runValidators: true }
  )
  res.json({ product })
})

export const deleteProduct = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID' })
  }
  const product = await Product.findById(req.params.id)
  if (!product) return res.status(404).json({ message: 'Product not found' })
  await product.deleteOne()
  res.json({ message: 'Product deleted successfully' })
})
