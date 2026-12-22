import mongoose from 'mongoose'
import Product from '../models/Product.js'
import { priceItems } from '../../shared/pricing.mjs'

export function requireValid(condition, message, statusCode = 400) {
  if (!condition) throw Object.assign(new Error(message), { statusCode })
}

// Product stock is shared by all finishes. Charge only database prices.
export async function quote(lines, session = null) {
  requireValid(Array.isArray(lines) && lines.length, 'Expected at least one item')
  const merged = new Map()
  const counts = new Map()
  for (const line of lines) {
    const id = String(line?.productId ?? line?.id ?? line?._id ?? '').toLowerCase()
    const qty = Number(line?.quantity ?? line?.qty ?? line?.qtyOrdered ?? 1)
    const finish = line?.finish ?? ''
    requireValid(mongoose.isObjectIdOrHexString(id) && typeof finish === 'string', 'Invalid product or finish')
    const count = (counts.get(id) || 0) + qty
    requireValid(Number.isInteger(qty) && qty > 0 && count <= 50, 'Quantity must be between 1 and 50 per product')
    counts.set(id, count)
    const key = JSON.stringify([id, finish])
    merged.set(key, { productId: id, finish, quantity: (merged.get(key)?.quantity || 0) + qty })
  }
  const products = await Product.find({ _id: { $in: [...counts.keys()] } }).session(session)
  const byId = new Map(products.map(p => [String(p._id), p]))
  const items = [...merged.values()].map(line => {
    const product = byId.get(line.productId)
    requireValid(product, 'Product unavailable')
    requireValid(!line.finish || product.model3d?.variants?.some(v => v.name === line.finish), 'Finish unavailable')
    requireValid(product.stock >= counts.get(line.productId), 'Insufficient stock for ' + product.title)
    return {
      ...line, title: product.title || product.name, price: product.price,
      image: product.image || product.images?.[0] || product.thumbnail || ''
    }
  })
  return { items, counts, byId, pricing: priceItems(items) }
}

export async function reserve(counts, session = null) {
  const decremented = []
  try {
    for (const [id, qty] of counts) {
      const result = await Product.updateOne({ _id: id, stock: { $gte: qty } }, { $inc: { stock: -qty } }, { session })
      requireValid(result.modifiedCount, 'Insufficient stock')
      decremented.push([id, qty])
    }
  } catch (error) {
    if (!session) await restore(decremented)
    throw error
  }
}

export async function restore(counts, session = null) {
  for (const [id, qty] of counts) {
    await Product.updateOne({ _id: id }, { $inc: { stock: qty } }, { session })
  }
}
