import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import productsData from './data/products.js'
import Product from './models/Product.js'
import User from './models/User.js'
import { inferCategoryFromTitle } from './utils/categoryHelper.js'

const getImageUrl = (value, title) => {
  if (!value) return ''
  if (/^https?:\/\//i.test(value) || value.startsWith('/models/') || value.startsWith('/uploads/')) {
    return value
  }
  const seed = encodeURIComponent((title || 'product').replace(/\s+/g, '-').toLowerCase())
  return `https://picsum.photos/seed/${seed}/600/600`
}

const MODEL_CATALOG = [
  {
    match: /headphone|wh-1000|bose quiet|airpods max|beats/i,
    model3d: {
      modelUrl: '/models/headphones.glb',
      posterUrl: '/models/posters/headphones.png',
      label: 'Interactive 3D Concept Model',
      scale: 7.8,
      cameraPosition: [0.95, 0.35, 3.0],
      variants: [
        { name: 'Midnight Navy', color: '#212936', metalness: 0.65, roughness: 0.28 },
        { name: 'Brushed Silver', color: '#c4cad4', metalness: 0.85, roughness: 0.22 },
        { name: 'Warm Copper', color: '#8f4720', metalness: 0.78, roughness: 0.26 },
        { name: 'Slate Graphite', color: '#3b4252', metalness: 0.55, roughness: 0.36 }
      ]
    }
  },
  {
    match: /watch|smartwatch|fitbit|garmin/i,
    model3d: {
      modelUrl: '/models/smartwatch.glb',
      posterUrl: '/models/posters/smartwatch.png',
      label: 'Interactive 3D Concept Model',
      scale: 12.5,
      cameraPosition: [0, 1.35, 2.8],
      variants: [
        { name: 'Obsidian Titanium', color: '#2b323d', metalness: 0.88, roughness: 0.24 },
        { name: 'Natural Titanium', color: '#b8bec8', metalness: 0.90, roughness: 0.20 },
        { name: 'Deep Bronze', color: '#7b4827', metalness: 0.84, roughness: 0.26 }
      ]
    }
  },
  {
    match: /macbook|laptop|thinkpad|xps|zenbook|pavilion/i,
    model3d: {
      modelUrl: '/models/laptop.glb',
      posterUrl: '/models/posters/laptop.png',
      label: 'Interactive 3D Concept Model',
      scale: 4.9,
      cameraPosition: [0.6, 1.1, 3.1],
      variants: [
        { name: 'Anodized Silver', color: '#bcc2cc', metalness: 0.88, roughness: 0.24 },
        { name: 'Space Charcoal', color: '#2d333d', metalness: 0.85, roughness: 0.28 },
        { name: 'Midnight Ink', color: '#1b2433', metalness: 0.82, roughness: 0.26 }
      ]
    }
  },
  {
    match: /speaker|echo|soundlink|homepod|jbl/i,
    model3d: {
      modelUrl: '/models/speaker.glb',
      posterUrl: '/models/posters/speaker.png',
      label: 'Interactive 3D Concept Model',
      scale: 8.6,
      cameraPosition: [0, 0.85, 3.1],
      variants: [
        { name: 'Charcoal Fabric', color: '#2b3240', metalness: 0.12, roughness: 0.84 },
        { name: 'Stone Gray', color: '#7a8290', metalness: 0.10, roughness: 0.86 },
        { name: 'Deep Navy', color: '#1a273d', metalness: 0.15, roughness: 0.82 }
      ]
    }
  },
  {
    match: /iphone|galaxy|pixel|smartphone|oneplus|phone/i,
    model3d: {
      modelUrl: '/models/smartphone.glb',
      posterUrl: '/models/posters/smartphone.png',
      label: 'Interactive 3D Concept Model',
      scale: 10.2,
      cameraPosition: [1.6, 0.55, 2.7],
      variants: [
        { name: 'Graphite Titanium', color: '#303742', metalness: 0.86, roughness: 0.24 },
        { name: 'Silver Titanium', color: '#c4c9d1', metalness: 0.90, roughness: 0.20 },
        { name: 'Desert Amber', color: '#9c6644', metalness: 0.82, roughness: 0.26 }
      ]
    }
  }
]

const matchModel3d = (title = '') => {
  const hit = MODEL_CATALOG.find((entry) => entry.match.test(title))
  return hit ? hit.model3d : undefined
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
  const model3d = payload.model3d || matchModel3d(title)

  return {
    ...payload,
    name,
    title,
    image,
    images,
    thumbnail: payload.thumbnail ? getImageUrl(payload.thumbnail, title) : image,
    oldPrice,
    originalPrice,
    discountPercentage:
      payload.discountPercentage ??
      (oldPrice && oldPrice > payload.price ? Math.round(((oldPrice - payload.price) / oldPrice) * 100) : 0),
    featured,
    isFeatured: featured,
    category: payload.category?.trim() || inferCategoryFromTitle(title),
    ...(model3d ? { model3d } : {})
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
    const existing = await Product.find({ title: { $in: titles } }).select('_id title model3d').lean()
    const existingTitles = new Set(existing.map((product) => product.title))
    const missing = normalizedProducts.filter((product) => !existingTitles.has(product.title))

    console.log('existing:', existing.length, 'missing:', missing.length)
    if (missing.length > 0) {
      await Product.insertMany(missing)
      console.log('inserted', missing.length)
    } else {
      console.log('no missing products inserted')
    }

    // Backfill optional 3D concept models onto matching existing products safely without overwriting user edits
    let updated3d = 0
    for (const prod of existing) {
      const matched = matchModel3d(prod.title)
      if (matched && (!prod.model3d?.modelUrl || prod.model3d.modelUrl === matched.modelUrl)) {
        await Product.findByIdAndUpdate(prod._id, { $set: { model3d: matched } })
        updated3d += 1
      }
    }
    const total3d = await Product.countDocuments({ 'model3d.modelUrl': { $exists: true, $ne: '' } })
    console.log(`3D-enabled products: ${total3d} (backfilled: ${updated3d})`)

    const seededOwner = await ensureAdminUser({
      label: 'owner/video admin (SEED_ADMIN_*)',
      email: process.env.SEED_ADMIN_EMAIL,
      password: process.env.SEED_ADMIN_PASSWORD,
      firstName: 'Store',
      lastName: 'Admin'
    })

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
