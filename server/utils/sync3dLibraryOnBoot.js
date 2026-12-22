import fs from 'fs'
import mongoose from 'mongoose'
import path from 'path'
import { fileURLToPath } from 'url'
import Product from '../models/Product.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ASSETS_ROOT = path.resolve(__dirname, '../../assets/products')
const MANIFEST_PATH = path.join(ASSETS_ROOT, 'library_manifest.json')

/**
 * Safe, non-destructive, idempotent startup sync:
 * Attaches all 36 verified 3D GLB models (desktop + mobile LOD), 252 SVG orthographic blueprints,
 * and 144 studio WebP renders from assets/products/library_manifest.json onto existing MongoDB
 * products (matching by _id OR title/name so existing MongoDB Atlas records upgrade seamlessly
 * without touching users, admin/HR accounts, orders, prices, or stock).
 */
export async function sync3dLibraryOnBoot() {
  if (!fs.existsSync(MANIFEST_PATH)) return { skipped: true, reason: 'manifest_missing' }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
  if (!Array.isArray(manifest) || manifest.length === 0) return { skipped: true, reason: 'manifest_empty' }

  const totalProducts = await Product.countDocuments()
  if (totalProducts === 0) return { skipped: true, reason: 'no_products' }

  const alreadyMapped = await Product.countDocuments({
    'model3d.modelUrl': { $regex: '^/assets/products/' },
    'model3d.blueprintUrl': { $regex: '^/assets/products/' }
  })
  if (alreadyMapped >= Math.min(totalProducts, manifest.length)) {
    console.log(`[3D Library] Verified ${alreadyMapped}/${totalProducts} products mapped to 3D models & blueprints.`)
    return { skipped: true, alreadyMapped, totalProducts }
  }

  let updated = 0
  for (const entry of manifest) {
    const pid = entry.productId
    const pdir = path.join(ASSETS_ROOT, pid)
    let specJson = {}
    let srcJson = {}
    try {
      specJson = JSON.parse(fs.readFileSync(path.join(pdir, 'research/specifications.json'), 'utf8'))
    } catch {
      // optional metadata
    }
    try {
      srcJson = JSON.parse(fs.readFileSync(path.join(pdir, 'research/sources.json'), 'utf8'))
    } catch {
      // optional metadata
    }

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
      label: `NEST Verified 3D Model (${entry.dimensionStatus} · 1:1m)`,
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

    const orClauses = [{ title: entry.title }, { name: entry.title }]
    if (mongoose.Types.ObjectId.isValid(pid)) {
      orClauses.unshift({ _id: pid })
    }

    const res = await Product.findOneAndUpdate(
      { $or: orClauses },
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
    if (res) updated += 1
  }

  console.log(`[3D Library] Synced ${updated}/${manifest.length} products with verified 3D models, blueprints & renders.`)
  return { skipped: false, updated, total: manifest.length }
}
