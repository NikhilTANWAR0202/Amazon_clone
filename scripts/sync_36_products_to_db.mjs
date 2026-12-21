/**
 * Strictly maps ALL 36 real MongoDB products 1-to-1 by exact _id to their own
 * verified Blender 3D models, 7 mesh-projected SVG blueprints, 4 EEVEE renders,
 * dimensions, animation types, and verified research sources.
 * NEVER touches production Atlas — operates strictly on local mongodb://127.0.0.1:27017/amazon_clone_3d_test.
 */
import fs from 'fs'
import path from 'path'
import mongoose from 'mongoose'
import { fileURLToPath } from 'url'
import Product from '../server/models/Product.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const REPO = path.resolve(__dirname, '..')
const ASSETS_ROOT = path.join(REPO, 'assets/products')
const MANIFEST_PATH = path.join(ASSETS_ROOT, 'library_manifest.json')
const MONGO_URI = process.env.LOCAL_MONGO_URI || 'mongodb://127.0.0.1:27017/amazon_clone_3d_test'

if (!MONGO_URI.includes('127.0.0.1') && !MONGO_URI.includes('localhost')) {
  throw new Error('Safety guard: sync_36_products_to_db.mjs only runs against local MongoDB!')
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
if (manifest.length !== 36) {
  throw new Error(`Expected 36 entries in library_manifest.json, found ${manifest.length}`)
}

await mongoose.connect(MONGO_URI)
let updated = 0
const missingIds = []

for (const entry of manifest) {
  const pid = entry.productId
  const pdir = path.join(ASSETS_ROOT, pid)
  const specJson = JSON.parse(fs.readFileSync(path.join(pdir, 'research/specifications.json'), 'utf8'))
  const srcJson = JSON.parse(fs.readFileSync(path.join(pdir, 'research/sources.json'), 'utf8'))

  const perspectiveUrl = entry.urls.renderPerspective
  const model3d = {
    modelUrl: entry.urls.modelOptimized,
    mobileModelUrl: entry.urls.modelMobile,
    highModelUrl: entry.urls.modelHigh,
    posterUrl: perspectiveUrl,
    blueprintUrl: entry.urls.blueprintComplete,
    blueprints: {
      front: entry.urls.blueprints.front,
      rear: entry.urls.blueprints.rear,
      left: entry.urls.blueprints.left,
      right: entry.urls.blueprints.right,
      top: entry.urls.blueprints.top,
      bottom: entry.urls.blueprints.bottom,
      complete: entry.urls.blueprintComplete
    },
    renders: {
      front: entry.urls.renderFront,
      rear: entry.urls.renderRear,
      side: entry.urls.renderSide,
      perspective: perspectiveUrl
    },
    label: `NOVORA Verified 3D Model (${entry.dimensionStatus} · 1:1m)`,
    modelNumber: entry.modelNumber,
    weight: specJson.weight,
    animationType: entry.animationType,
    dimensionsMm: entry.targetDimsMm,
    compiledBboxMm: entry.compiledBboxMm,
    dimensionStatus: entry.dimensionStatus,
    materialsSummary: specJson.materials || [],
    components: specJson.components || [],
    limitations: specJson.limitations || '',
    researchSourceUrl: srcJson.sources?.[0]?.url || '',
    researchSourceLabel: srcJson.sources?.[0]?.title || 'Manufacturer Technical Specifications',
    trianglesHigh: entry.trianglesHigh,
    bytesOptimized: entry.bytesOptimized,
    bytesMobile: entry.bytesMobile,
    mappingVerified: true,
    scale: 1.0,
    modelRotation: [0, 0, 0],
    cameraPosition: [2.1, 0.9, 3.8],
    variants: entry.colorways || []
  }

  const doc = await Product.findByIdAndUpdate(
    pid,
    {
      $set: {
        image: perspectiveUrl,
        thumbnail: perspectiveUrl,
        images: [perspectiveUrl, entry.urls.renderFront, entry.urls.renderSide, entry.urls.renderRear],
        model3d
      }
    },
    { returnDocument: 'after' }
  )
  if (!doc) {
    missingIds.push(pid)
  } else {
    updated += 1
  }
}

const totalInDb = await Product.countDocuments()
const mapped3dCount = await Product.countDocuments({ 'model3d.modelUrl': { $regex: '^/assets/products/' } })
console.log(JSON.stringify({ totalInDb, updated, mapped3dCount, missingIds }, null, 2))
await mongoose.disconnect()
if (updated !== 36 || mapped3dCount !== 36) {
  process.exit(1)
}
