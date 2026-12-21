import fs from 'fs'
import mongoose from 'mongoose'
import path from 'path'
import { fileURLToPath } from 'url'
import { validateUploadedAssetMagic } from '../middleware/assetUploadMiddleware.js'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const PRODUCTS_ASSETS_ROOT = path.resolve(__dirname, '../../assets/products')

export const getStats = asyncHandler(async (req, res) => {
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)

  const [
    totalRevenueResult,
    totalUsers,
    totalProducts,
    outOfStockProducts,
    pendingOrders,
    deliveredOrders,
    totalOrders,
    models3dCount,
    ordersByStatus,
    productsByCategory,
    revenueByDay,
    recentOrders,
    lowStockProducts
  ] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$total' } } }
    ]),
    User.countDocuments(),
    Product.countDocuments(),
    Product.countDocuments({ stock: 0 }),
    Order.countDocuments({ status: 'Pending' }),
    Order.countDocuments({ status: 'Delivered' }),
    Order.countDocuments(),
    Product.countDocuments({ 'model3d.modelUrl': { $exists: true, $ne: '' } }),
    Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 }, revenue: { $sum: '$total' } } },
      { $sort: { count: -1 } }
    ]),
    Product.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalStock: { $sum: '$stock' },
          avgPrice: { $avg: '$price' }
        }
      },
      { $sort: { count: -1 } }
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: fourteenDaysAgo }, status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    Order.find().sort('-createdAt').limit(10).populate('user', 'firstName lastName email'),
    Product.find({ stock: { $lte: 10 } }).sort('stock').limit(10)
  ])

  const totalRevenue = totalRevenueResult?.[0]?.totalRevenue || 0

  res.json({
    stats: {
      totalRevenue,
      totalUsers,
      totalProducts,
      outOfStockProducts,
      pendingOrders,
      deliveredOrders,
      totalOrders,
      models3dCount,
      ordersByStatus,
      productsByCategory,
      revenueByDay,
      recentOrders,
      lowStockProducts
    }
  })
})

export const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find()
    .select('-password -verificationToken -resetToken -resetTokenExpiry')
    .sort('-createdAt')
  res.json({ users })
})

export const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { role } = req.body
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid user ID' })
  if (!['user', 'admin'].includes(role)) return res.status(400).json({ message: 'Invalid role' })
  if (String(id) === String(req.user._id) && role !== 'admin') {
    return res.status(400).json({ message: 'Cannot remove your own admin privileges' })
  }
  const user = await User.findByIdAndUpdate(id, { role }, { returnDocument: 'after' }).select(
    '-password -verificationToken -resetToken -resetTokenExpiry'
  )
  if (!user) return res.status(404).json({ message: 'User not found' })
  res.json({ user })
})

export const updateUserBlock = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { blocked } = req.body
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid user ID' })
  if (String(id) === String(req.user._id) && blocked) {
    return res.status(400).json({ message: 'Cannot block your own account' })
  }
  const user = await User.findByIdAndUpdate(id, { blocked: Boolean(blocked) }, { returnDocument: 'after' }).select(
    '-password -verificationToken -resetToken -resetTokenExpiry'
  )
  if (!user) return res.status(404).json({ message: 'User not found' })
  res.json({ user })
})

export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid user ID' })
  if (String(id) === String(req.user._id)) {
    return res.status(400).json({ message: 'Cannot delete your own admin account' })
  }
  const user = await User.findById(id)
  if (!user) return res.status(404).json({ message: 'User not found' })
  await user.deleteOne()
  res.json({ message: 'User deleted successfully' })
})

export const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find().sort('-createdAt').populate('user', 'firstName lastName email')
  res.json({ orders })
})

export const getOrderById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Invalid order ID' })
  const order = await Order.findById(req.params.id).populate('user', 'firstName lastName email')
  if (!order) return res.status(404).json({ message: 'Order not found' })
  res.json({ order })
})

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { status } = req.body
  const allowedStatuses = ['Pending', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled']
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid order ID' })
  if (!allowedStatuses.includes(status)) return res.status(400).json({ message: 'Invalid order status' })

  const order = await Order.findById(id)
  if (!order) return res.status(404).json({ message: 'Order not found' })
  order.status = status
  order.statusTimeline = order.statusTimeline || []
  order.statusTimeline.push({ status, updatedAt: new Date() })
  await order.save()
  await order.populate('user', 'firstName lastName email')
  res.json({ order })
})

export const updateOrderReturnStatus = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { returnStatus } = req.body
  const allowedReturnStatuses = ['NotRequested', 'Requested', 'Approved', 'Rejected', 'Refunded']
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid order ID' })
  if (!allowedReturnStatuses.includes(returnStatus)) {
    return res.status(400).json({ message: 'Invalid return status' })
  }
  const order = await Order.findById(id)
  if (!order) return res.status(404).json({ message: 'Order not found' })
  order.returnStatus = returnStatus
  order.returnUpdatedAt = new Date()
  await order.save()
  await order.populate('user', 'firstName lastName email')
  res.json({ order })
})

export const confirmPayment = asyncHandler(async (req, res) => {
  const { id } = req.params
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid order ID' })
  const order = await Order.findById(id)
  if (!order) return res.status(404).json({ message: 'Order not found' })
  order.paymentStatus = 'Paid'
  order.paymentConfirmedAt = new Date()
  await order.save()
  await order.populate('user', 'firstName lastName email')
  res.json({ order })
})

export const deleteOrder = asyncHandler(async (req, res) => {
  const { id } = req.params
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid order ID' })
  const order = await Order.findById(id)
  if (!order) return res.status(404).json({ message: 'Order not found' })
  await order.deleteOne()
  res.json({ message: 'Order deleted successfully' })
})

/**
 * GET /api/admin/3d-assets
 * Returns live 3D model, blueprint, render & strict 1-to-1 product-ID mapping audit across ALL catalog products.
 */
export const get3dAssetsOverview = asyncHandler(async (req, res) => {
  const products = await Product.find().sort('category title').lean()
  let modelsReady = 0
  let blueprintsReady = 0
  let mappingVerifiedCount = 0
  let mismatchCount = 0
  let totalOptimizedBytes = 0
  let totalMobileBytes = 0

  const items = products.map((p) => {
    const pid = String(p._id)
    const m = p.model3d || {}
    const modelUrl = m.modelUrl || ''
    const blueprintUrl = m.blueprintUrl || m.blueprints?.complete || ''
    const isStrictSelfMapped =
      Boolean(modelUrl) &&
      modelUrl.startsWith(`/assets/products/${pid}/`) &&
      Boolean(blueprintUrl) &&
      blueprintUrl.startsWith(`/assets/products/${pid}/`)

    const modelExistsOnDisk = modelUrl.startsWith('/assets/products/')
      ? fs.existsSync(path.join(PRODUCTS_ASSETS_ROOT, modelUrl.replace(/^\/assets\/products\//, '')))
      : false
    const blueprintExistsOnDisk = blueprintUrl.startsWith('/assets/products/')
      ? fs.existsSync(path.join(PRODUCTS_ASSETS_ROOT, blueprintUrl.replace(/^\/assets\/products\//, '')))
      : false

    const hasModel = Boolean(modelUrl) && (modelExistsOnDisk || !modelUrl.startsWith('/assets/products/'))
    const hasBlueprint = Boolean(blueprintUrl) && (blueprintExistsOnDisk || !blueprintUrl.startsWith('/assets/products/'))
    const mappingStatus = !hasModel
      ? 'MISSING_MODEL'
      : isStrictSelfMapped && modelExistsOnDisk && blueprintExistsOnDisk
        ? 'VERIFIED_1_TO_1'
        : 'NEEDS_REVIEW'

    if (hasModel) modelsReady += 1
    if (hasBlueprint) blueprintsReady += 1
    if (mappingStatus === 'VERIFIED_1_TO_1') mappingVerifiedCount += 1
    else mismatchCount += 1

    totalOptimizedBytes += Number(m.bytesOptimized || 0)
    totalMobileBytes += Number(m.bytesMobile || 0)

    return {
      _id: pid,
      title: p.title || p.name,
      brand: p.brand,
      category: p.category,
      price: p.price,
      stock: p.stock,
      image: p.image,
      hasModel,
      hasBlueprint,
      mappingStatus,
      model3d: m
    }
  })

  res.json({
    summary: {
      totalProducts: products.length,
      modelsReady,
      blueprintsReady,
      mappingVerifiedCount,
      mismatchCount,
      coveragePercent: products.length ? Math.round((modelsReady / products.length) * 100) : 0,
      totalOptimizedMB: Number((totalOptimizedBytes / (1024 * 1024)).toFixed(2)),
      totalMobileMB: Number((totalMobileBytes / (1024 * 1024)).toFixed(2))
    },
    items
  })
})

/**
 * PUT /api/admin/products/:id/3d-config
 * Updates 3D scale, rotation, default camera angle, animation type, variants, and verification status.
 */
export const updateProduct3dConfig = asyncHandler(async (req, res) => {
  const { id } = req.params
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid product ID' })

  const product = await Product.findById(id)
  if (!product) return res.status(404).json({ message: 'Product not found' })

  const allowedAnimations = new Set([
    'laptop_hinge',
    'mouse_wheel',
    'book_cover',
    'case_lid',
    'mixer_tilt',
    'drawer_slide',
    'blade_spin',
    'lamp_tilt',
    'cloth_sway',
    'phone_turn',
    'watch_turn',
    'headphones_float',
    'turntable'
  ])

  const body = req.body || {}
  const current = product.model3d?.toObject ? product.model3d.toObject() : { ...(product.model3d || {}) }

  if (typeof body.scale !== 'undefined') {
    const s = Number(body.scale)
    if (!Number.isFinite(s) || s < 0.05 || s > 50) {
      return res.status(400).json({ message: 'Scale must be a number between 0.05 and 50' })
    }
    current.scale = s
  }
  if (Array.isArray(body.modelRotation) && body.modelRotation.length === 3) {
    current.modelRotation = body.modelRotation.map((n) => (Number.isFinite(Number(n)) ? Number(n) : 0))
  }
  if (Array.isArray(body.cameraPosition) && body.cameraPosition.length === 3) {
    current.cameraPosition = body.cameraPosition.map((n) => (Number.isFinite(Number(n)) ? Number(n) : 0))
  }
  if (typeof body.animationType === 'string' && allowedAnimations.has(body.animationType)) {
    current.animationType = body.animationType
  }
  if (typeof body.label === 'string' && body.label.trim()) {
    current.label = body.label.trim().slice(0, 120)
  }
  if (typeof body.dimensionStatus === 'string' && ['VERIFIED', 'STANDARD', 'ESTIMATED'].includes(body.dimensionStatus)) {
    current.dimensionStatus = body.dimensionStatus
  }
  if (typeof body.mappingVerified === 'boolean') {
    current.mappingVerified = body.mappingVerified
  }
  if (Array.isArray(body.variants)) {
    current.variants = body.variants
      .filter((v) => v && typeof v.name === 'string' && typeof v.color === 'string')
      .slice(0, 8)
      .map((v) => ({
        name: v.name.trim().slice(0, 48),
        color: /^#[0-9a-fA-F]{3,8}$/.test(v.color.trim()) ? v.color.trim() : '#1F3FB0',
        metalness: Math.min(1, Math.max(0, Number(v.metalness ?? 0.3))),
        roughness: Math.min(1, Math.max(0, Number(v.roughness ?? 0.45)))
      }))
  }

  product.model3d = current
  await product.save()
  res.json({ product })
})

/**
 * POST /api/admin/products/:id/upload-3d
 * Securely uploads a .glb 3D model, .svg technical blueprint, or .webp/.png reference render for a specific product ID.
 */
export const uploadProduct3dAsset = asyncHandler(async (req, res) => {
  const { id } = req.params
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid product ID' })
  if (!req.file) return res.status(400).json({ message: 'No asset file uploaded' })

  const ext = path.extname(req.file.filename).toLowerCase()
  const check = validateUploadedAssetMagic(req.file.path, ext)
  if (!check.ok) {
    fs.unlinkSync(req.file.path)
    return res.status(400).json({ message: check.reason })
  }

  const product = await Product.findById(id)
  if (!product) {
    fs.unlinkSync(req.file.path)
    return res.status(404).json({ message: 'Product not found' })
  }

  const sub = ext === '.glb' ? 'models' : ext === '.svg' ? 'blueprints' : 'renders'
  const publicUrl = `/assets/products/${id}/${sub}/${req.file.filename}`
  const targetSlot = String(req.body?.slot || '').trim().toLowerCase()
  const current = product.model3d?.toObject ? product.model3d.toObject() : { ...(product.model3d || {}) }

  if (ext === '.glb') {
    if (targetSlot === 'mobile') {
      current.mobileModelUrl = publicUrl
      current.bytesMobile = req.file.size
    } else if (targetSlot === 'high') {
      current.highModelUrl = publicUrl
    } else {
      current.modelUrl = publicUrl
      current.bytesOptimized = req.file.size
    }
    current.mappingVerified = true
  } else if (ext === '.svg') {
    current.blueprints = { ...(current.blueprints || {}) }
    if (['front', 'rear', 'left', 'right', 'top', 'bottom', 'complete'].includes(targetSlot)) {
      current.blueprints[targetSlot] = publicUrl
      if (targetSlot === 'complete') current.blueprintUrl = publicUrl
    } else {
      current.blueprintUrl = publicUrl
      current.blueprints.complete = publicUrl
    }
  } else {
    current.posterUrl = publicUrl
    product.image = publicUrl
    product.thumbnail = publicUrl
  }

  product.model3d = current
  await product.save()
  res.status(201).json({
    message: '3D product asset uploaded and verified',
    assetUrl: publicUrl,
    bytes: req.file.size,
    product
  })
})
