import mongoose from 'mongoose'
import Cart from '../models/Cart.js'
import Product from '../models/Product.js'
import asyncHandler from '../utils/asyncHandler.js'

export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id })
  res.json({ cart: cart || { items: [] } })
})

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, qty = 1 } = req.body
  const parsedQty = Number(qty)
  if (!productId || !mongoose.Types.ObjectId.isValid(String(productId))) {
    return res.status(400).json({ message: 'Valid Product ID is required' })
  }
  if (!Number.isInteger(parsedQty) || parsedQty <= 0 || parsedQty > 50) {
    return res.status(400).json({ message: 'Quantity must be a positive integer between 1 and 50' })
  }

  const product = await Product.findById(productId)
  if (!product) return res.status(404).json({ message: 'Product not found' })
  if ((product.stock || 0) <= 0) return res.status(400).json({ message: 'Product is out of stock' })

  let cart = await Cart.findOne({ user: req.user._id })
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] })
  }

  const existing = cart.items.find((item) => item.productId.toString() === String(productId))
  if (existing) {
    existing.qty = Math.min(existing.qty + parsedQty, product.stock)
    existing.price = product.price
    existing.stock = product.stock
  } else {
    cart.items.push({
      productId,
      title: product.title || product.name,
      price: product.price,
      image: product.thumbnail || product.images?.[0] || product.image || '',
      qty: Math.min(parsedQty, product.stock),
      stock: product.stock
    })
  }

  cart.updatedAt = Date.now()
  await cart.save()
  res.json({ cart })
})

export const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params
  const parsedQty = Number(req.body.qty)
  if (!mongoose.Types.ObjectId.isValid(String(productId))) {
    return res.status(400).json({ message: 'Invalid Product ID' })
  }
  if (!Number.isInteger(parsedQty) || parsedQty > 50) {
    return res.status(400).json({ message: 'Valid integer quantity is required' })
  }

  const product = await Product.findById(productId)
  if (!product) return res.status(404).json({ message: 'Product not found' })

  const cart = await Cart.findOne({ user: req.user._id })
  if (!cart) return res.status(404).json({ message: 'Cart not found' })

  const item = cart.items.find((i) => i.productId.toString() === String(productId))
  if (!item) return res.status(404).json({ message: 'Cart item not found' })

  if (parsedQty <= 0) {
    cart.items = cart.items.filter((i) => i.productId.toString() !== String(productId))
  } else {
    item.qty = Math.min(parsedQty, product.stock)
    item.price = product.price
    item.stock = product.stock
  }

  cart.updatedAt = Date.now()
  await cart.save()
  res.json({ cart })
})

export const removeCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params
  const cart = await Cart.findOne({ user: req.user._id })
  if (!cart) return res.status(404).json({ message: 'Cart not found' })

  cart.items = cart.items.filter((item) => item.productId.toString() !== String(productId))
  cart.updatedAt = Date.now()
  await cart.save()
  res.json({ cart })
})

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id })
  if (cart) {
    cart.items = []
    cart.updatedAt = Date.now()
    await cart.save()
  }
  res.json({ cart: { items: [] } })
})
