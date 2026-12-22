import Cart from '../models/Cart.js'
import asyncHandler from '../utils/asyncHandler.js'
import { quote, requireValid } from '../utils/quote.js'

const get = async user => (await Cart.findOne({ user })) || new Cart({ user, items: [] })
const matches = (item, id, finish = '') =>
  String(item.productId) === id && (item.finish || '') === finish

async function save(cart, lines, res) {
  if (lines.length) {
    const { items, byId } = await quote(lines)
    cart.items = items.map(({ quantity, ...line }) => ({
      ...line, qty: quantity, stock: byId.get(line.productId).stock
    }))
  } else {
    cart.items = []
  }
  cart.updatedAt = new Date()
  await cart.save()
  res.json({ cart })
}

export const getCart = asyncHandler(async (req, res) => {
  res.json({ cart: await get(req.user._id) })
})

export const addToCart = asyncHandler(async (req, res) => {
  const cart = await get(req.user._id)
  const { productId, qty = 1, finish } = req.body
  await save(cart, [...cart.items, { productId, qty, finish }], res)
})

// One write for the whole guest bag. Retrying the same merge must not double quantities.
export const mergeCart = asyncHandler(async (req, res) => {
  const { items, mergeId } = req.body
  requireValid(Array.isArray(items) && typeof mergeId === 'string' && /^[a-z0-9-]{16,64}$/i.test(mergeId), 'Invalid bag')
  const cart = await get(req.user._id)
  if (cart.lastMergeId === mergeId) return res.json({ cart })
  cart.lastMergeId = mergeId
  await save(cart, [...cart.items, ...items], res)
})

export const updateCartItem = asyncHandler(async (req, res) => {
  const cart = await get(req.user._id)
  const item = cart.items.find(i => matches(i, req.params.productId, req.body.finish))
  requireValid(item, 'Item not found', 404)
  const qty = Number(req.body.qty)
  requireValid(Number.isInteger(qty) && qty >= 0, 'Invalid quantity')
  if (qty) item.qty = qty
  await save(cart, qty ? cart.items : cart.items.filter(i => i !== item), res)
})

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await get(req.user._id)
  cart.items = cart.items.filter(i => !matches(i, req.params.productId, req.query.finish))
  cart.updatedAt = new Date()
  await cart.save()
  res.json({ cart })
})

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { items: [], updatedAt: new Date() })
  res.json({ cart: { items: [] } })
})
