import 'dotenv/config'
import bcrypt from 'bcryptjs'
import fs from 'fs'
import mongoose from 'mongoose'
import path from 'path'
import { fileURLToPath } from 'url'
import productsData from './data/products.js'
import Product from './models/Product.js'
import User from './models/User.js'
import { inferCategoryFromTitle } from './utils/categoryHelper.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const MANIFEST_PATH = path.resolve(__dirname, '../assets/products/library_manifest.json')

let MANIFEST_BY_SLUG = new Map()
try {
  if (fs.existsSync(MANIFEST_PATH)) {
    const arr = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    for (const entry of arr) {
      MANIFEST_BY_SLUG.set(entry.slug, entry)
    }
  }
} catch {
  // manifest optional in minimal test setups
}

const slugifyTitle = (title = 'product') =>
  String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const getImageUrl = (value, title) => {
  const localStudio = `/studio-assets/${slugifyTitle(title)}.png`
  if (!value) return localStudio
  if (value.startsWith('/studio-assets/') || value.startsWith('/models/') || value.startsWith('/uploads/')) {
    return value
  }
  if (/^https?:\/\//i.test(value) && !value.includes('picsum.photos')) {
    return value
  }
  return localStudio
}

const matchModel3d = (title = '') => {
  // Strictly 1-to-1 by verified product slug from assets/products/library_manifest.json — ZERO fallback guesses!
  const entry = MANIFEST_BY_SLUG.get(slugifyTitle(title))
  if (!entry) return undefined
  return {
    modelUrl: entry.urls.modelOptimized,
    mobileModelUrl: entry.urls.modelMobile,
    highModelUrl: entry.urls.modelHigh,
    posterUrl: entry.urls.renderPerspective,
    blueprintUrl: entry.urls.blueprintComplete,
    blueprints: { ...entry.urls.blueprints, complete: entry.urls.blueprintComplete },
    renders: {
      front: entry.urls.renderFront,
      rear: entry.urls.renderRear,
      side: entry.urls.renderSide,
      perspective: entry.urls.renderPerspective
    },
    label: `NOVORA Verified 3D Model (${entry.dimensionStatus} · 1:1m)`,
    modelNumber: entry.modelNumber,
    animationType: entry.animationType,
    dimensionsMm: entry.targetDimsMm,
    compiledBboxMm: entry.compiledBboxMm,
    dimensionStatus: entry.dimensionStatus,
    trianglesHigh: entry.trianglesHigh,
    bytesOptimized: entry.bytesOptimized,
    bytesMobile: entry.bytesMobile,
    mappingVerified: true,
    scale: 1.0,
    modelRotation: [0, 0, 0],
    cameraPosition: [2.1, 0.9, 3.8],
    variants: entry.colorways || []
  }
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
    const existing = await Product.find({ title: { $in: titles } }).select('_id title image model3d').lean()
    const existingTitles = new Set(existing.map((product) => product.title))
    const missing = normalizedProducts.filter((product) => !existingTitles.has(product.title))

    console.log('existing:', existing.length, 'missing:', missing.length)
    if (missing.length > 0) {
      await Product.insertMany(missing)
      console.log('inserted', missing.length)
    } else {
      console.log('no missing products inserted')
    }

    // Backfill optional 3D concept models & replace legacy picsum placeholders with original studio assets
    let updated3d = 0
    let upgradedMedia = 0
    for (const prod of existing) {
      const setPayload = {}
      const matched = matchModel3d(prod.title)
      if (matched && (!prod.model3d?.modelUrl || prod.model3d.modelUrl === matched.modelUrl)) {
        setPayload.model3d = matched
        updated3d += 1
      }
      const localStudio = `/studio-assets/${slugifyTitle(prod.title)}.png`
      if (!prod.image || String(prod.image).includes('picsum.photos')) {
        setPayload.image = localStudio
        setPayload.thumbnail = localStudio
        setPayload.images = [localStudio]
        upgradedMedia += 1
      }
      if (Object.keys(setPayload).length > 0) {
        await Product.findByIdAndUpdate(prod._id, { $set: setPayload })
      }
    }
    const total3d = await Product.countDocuments({ 'model3d.modelUrl': { $exists: true, $ne: '' } })
    console.log(`3D-enabled products: ${total3d} (updated3d: ${updated3d}, studioMediaUpgraded: ${upgradedMedia})`)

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
