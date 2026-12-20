import mongoose from 'mongoose'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'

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
