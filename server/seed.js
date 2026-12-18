import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import productsData from './data/products.js'
import Product from './models/Product.js'
import User from './models/User.js'
import { inferCategoryFromTitle } from './utils/categoryHelper.js'

const getImageUrl = (value, title) => {
  if (!value) return ''
  if (/^https?:\/\//i.test(value)) return value
  const seed = encodeURIComponent((title || 'product').replace(/\s+/g, '-').toLowerCase())
  return `https://picsum.photos/seed/${seed}/600/600`
}

const normalizeProduct = (payload) => {
  const name = payload.name || payload.title
  const title = payload.title || payload.name
  const rawImage = payload.image || payload.thumbnail || (Array.isArray(payload.images) ? payload.images[0] : '')
  const image = getImageUrl(rawImage, title)
  const images = payload.images?.length ? payload.images.map((img) => getImageUrl(img, title)) : image ? [image] : []
  const oldPrice = payload.oldPrice ?? payload.originalPrice
  const originalPrice = payload.originalPrice ?? payload.oldPrice
  const featured = payload.featured ?? payload.isFeatured ?? false

  return {
    ...payload,
    name,
    title,
    image,
    images,
    thumbnail: payload.thumbnail ? getImageUrl(payload.thumbnail, title) : image,
    oldPrice,
    originalPrice,
    featured,
    isFeatured: featured,
    category: payload.category?.trim() || inferCategoryFromTitle(title)
  }
}

const ensureAdminUser = async ({ label, email, password, firstName, lastName }) => {
  const normalizedEmail = email?.trim().toLowerCase()
  if (!normalizedEmail || !password) {
    console.log(`skipping ${label}: env vars not set`)
    return false
  }
  const existing = await User.findOne({ email: normalizedEmail })
  if (existing) {
    console.log(`${label} already exists:`, normalizedEmail)
    return true
  }
  const hashed = await bcrypt.hash(password, 12)
  await User.create({
    firstName,
    lastName,
    email: normalizedEmail,
    password: hashed,
    role: 'admin',
    emailVerified: true
  })
  console.log(`created ${label}:`, normalizedEmail)
  return true
}

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/amazon_clone')

    const normalizedProducts = productsData.map(normalizeProduct)
    const titles = normalizedProducts.map((product) => product.title)
    const existing = await Product.find({ title: { $in: titles } }).select('title').lean()
    const existingTitles = new Set(existing.map((product) => product.title))
    const missing = normalizedProducts.filter((product) => !existingTitles.has(product.title))

    console.log('existing:', existing.length, 'missing:', missing.length)
    if (missing.length > 0) {
      await Product.insertMany(missing)
      console.log('inserted', missing.length)
    } else {
      console.log('no missing products inserted')
    }

    // Account 1: Owner / Video demo admin (full access)
    const seededOwner = await ensureAdminUser({
      label: 'owner/video admin (SEED_ADMIN_*)',
      email: process.env.SEED_ADMIN_EMAIL,
      password: process.env.SEED_ADMIN_PASSWORD,
      firstName: 'Store',
      lastName: 'Admin'
    })

    // Account 2: Dedicated HR admin (full access, separate from owner)
    const seededHr = await ensureAdminUser({
      label: 'HR admin (HR_ADMIN_*)',
      email: process.env.HR_ADMIN_EMAIL,
      password: process.env.HR_ADMIN_PASSWORD,
      firstName: 'HR',
      lastName: 'Reviewer'
    })

    if (!seededOwner && !seededHr) {
      console.warn('No admin account created. Set SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD and/or HR_ADMIN_EMAIL/HR_ADMIN_PASSWORD.')
    }

    await mongoose.disconnect()
  } catch (err) {
    console.error(err)
    process.exit(1)
  }
}

run()
