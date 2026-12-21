/**
 * NOVORA — Curved 3D Product Archive Configuration & Exact Reference Arc Mathematics
 * Connects strictly to real MongoDB categories (9) and products (36).
 */

export const ARCHIVE_PERSPECTIVE = 1400

export const CATEGORY_DEFINITIONS = [
  {
    name: 'Electronics',
    slug: 'electronics',
    collectionNo: '01',
    shortLabel: 'ELEC',
    subtitle: 'ACOUSTICS & PRECISION DEVICES',
    description:
      'Reference noise-cancelling headphones, optical mirrorless cameras, precision peripherals, and spatial audio hardware.'
  },
  {
    name: 'Laptops',
    slug: 'laptops',
    collectionNo: '02',
    shortLabel: 'LAPT',
    subtitle: 'ULTRA-THIN COMPUTING',
    description:
      'CNC anodized aluminum notebooks engineered for silent thermal performance, precision displays, and studio mobility.'
  },
  {
    name: 'Mobiles',
    slug: 'mobiles',
    collectionNo: '03',
    shortLabel: 'MOBI',
    subtitle: 'GRADE-5 TITANIUM TELEPHONY',
    description:
      'Flagship titanium and ceramic smartphones featuring multi-element Pro optics, OLED displays, and machined tactile controls.'
  },
  {
    name: 'Gaming',
    slug: 'gaming',
    collectionNo: '04',
    shortLabel: 'GAME',
    subtitle: 'INTERACTIVE HARDWARE',
    description:
      'Next-generation consoles, haptic wireless controllers, and low-latency competitive gaming peripherals.'
  },
  {
    name: 'Fashion',
    slug: 'fashion',
    collectionNo: '05',
    shortLabel: 'FASH',
    subtitle: 'ESSENTIAL APPAREL & TEXTILES',
    description:
      'Structured everyday garments, sculpted footwear, and classic eyewear curated for clean architectural proportion.'
  },
  {
    name: 'Kitchen',
    slug: 'kitchen',
    collectionNo: '06',
    shortLabel: 'KITC',
    subtitle: 'CULINARY INSTRUMENTS',
    description:
      'Precision espresso machines, counter stand mixers, and modern kitchen tools built with brushed metal and glass.'
  },
  {
    name: 'Home',
    slug: 'home',
    collectionNo: '07',
    shortLabel: 'HOME',
    subtitle: 'DOMESTIC LIGHTING & OBJECTS',
    description:
      'Ergonomic seating, quiet air purification, and warm ambient architectural lighting for calm living spaces.'
  },
  {
    name: 'Sports',
    slug: 'sports',
    collectionNo: '08',
    shortLabel: 'SPRT',
    subtitle: 'ATHLETIC & OUTDOOR GEAR',
    description:
      'Modular home strength equipment, technical outdoor shelter, and daily movement essentials built for longevity.'
  },
  {
    name: 'Books',
    slug: 'books',
    collectionNo: '09',
    shortLabel: 'BOOK',
    subtitle: 'MONOGRAPHS & TECHNICAL PRESS',
    description:
      'Foundational volumes on craft, systems engineering, and deliberate design habits printed for lasting reference.'
  }
]

/**
 * Dynamic 36/36 Technical Blueprint & Verified Specification Resolver
 * Reads strictly from each product's own MongoDB `model3d` record — ZERO unrelated fallback models!
 */
export function getProductBlueprint(product) {
  if (!product) return null
  const m = product.model3d
  if (!m) return null
  const bps = m.blueprints || {}
  const completeUrl = bps.complete || m.blueprintUrl || ''
  if (!completeUrl && !bps.front) return null

  const dims = Array.isArray(m.dimensionsMm) && m.dimensionsMm.length === 3 ? m.dimensionsMm : null
  const bbox = Array.isArray(m.compiledBboxMm) && m.compiledBboxMm.length === 3 ? m.compiledBboxMm : null
  const status = m.dimensionStatus || 'STANDARD'

  const views = [
    bps.front && { id: 'front', label: 'Front', url: bps.front },
    bps.rear && { id: 'rear', label: 'Rear', url: bps.rear },
    bps.left && { id: 'left', label: 'Left Side', url: bps.left },
    bps.right && { id: 'right', label: 'Right Side', url: bps.right },
    bps.top && { id: 'top', label: 'Top Plan', url: bps.top },
    bps.bottom && { id: 'bottom', label: 'Bottom', url: bps.bottom }
  ].filter(Boolean)

  const specs = []
  if (dims) {
    specs.push({
      label: 'Dimensions (W × D × H)',
      value: `${dims[0]} × ${dims[1]} × ${dims[2]} mm`,
      status
    })
  }
  if (bbox) {
    specs.push({
      label: '3D Mesh Bounding Box',
      value: `${bbox[0]} × ${bbox[1]} × ${bbox[2]} mm`,
      status: 'AUDITED'
    })
  }
  if (m.weight) {
    specs.push({ label: 'Mass / Weight', value: m.weight, status })
  }
  if (m.modelNumber) {
    specs.push({ label: 'Model Identifier', value: m.modelNumber, status: 'VERIFIED' })
  }
  if (m.trianglesHigh) {
    const optKb = m.bytesOptimized ? `${(m.bytesOptimized / 1024).toFixed(1)} KB` : 'Optimized'
    const mobKb = m.bytesMobile ? `${(m.bytesMobile / 1024).toFixed(1)} KB` : ''
    specs.push({
      label: 'GLB Geometry & LOD Budget',
      value: `${m.trianglesHigh.toLocaleString()} tris · ${optKb} desktop${mobKb ? ` / ${mobKb} mobile` : ''}`,
      status: 'AUDITED'
    })
  }
  if (m.animationType) {
    specs.push({
      label: 'Interactive Motion Rig',
      value: m.animationType.replace(/_/g, ' ').toUpperCase(),
      status: 'AUDITED'
    })
  }

  return {
    modelNumber: m.modelNumber || `${product.brand || 'NOVORA'} · ${String(product._id).slice(-6).toUpperCase()}`,
    accuracyBadge: m.label || `NOVORA Verified 3D Model (${status} · 1:1m)`,
    dimensionStatus: status,
    dimensionsMm: dims,
    compiledBboxMm: bbox,
    disclaimer:
      m.limitations ||
      'Exact orthographic blueprint projected directly from the verified Blender 3D product mesh. Reconstructed technical reference; not an official factory CAD file.',
    views,
    referenceSheetUrl: completeUrl || bps.front,
    sourceUrl: m.researchSourceUrl || '',
    sourceLabel: m.researchSourceLabel || 'Technical Specification Reference',
    specs,
    components: Array.isArray(m.components) ? m.components : [],
    materials: Array.isArray(m.materialsSummary) ? m.materialsSummary : []
  }
}

/**
 * Exact Leon Vasari Curved Arc Mathematics (P = 1400)
 */
export const smoothstep = (x) => x * x * (3 - 2 * x)

export const scaleAt = (u, U) => 1 / (1 + Math.pow(Math.abs(u) / U, 1.6))

export function centerExpansion(r) {
  if (Math.abs(r) >= 1) return Math.sign(r) * 0.5
  return (r + Math.sin(Math.PI * r) / Math.PI) / 2
}

export function buildArcIntegral(U) {
  const XS = []
  let acc = 0
  for (let u = 0; u <= U * 3.4; u += 2) {
    XS.push(acc)
    acc += 2 / (1 + Math.pow(u / U, 1.6))
  }
  return XS
}

export function screenXAt(u, XS) {
  if (!XS.length) return 0
  const idx = Math.min(XS.length - 1, Math.floor(Math.abs(u) / 2))
  return Math.sign(u) * XS[idx]
}

export function arcOffset(r, ws, d, gap) {
  return r * (ws + gap) + (d - ws + gap * 1.4) * centerExpansion(r)
}

export function wrapRel(v, s, total) {
  let r = (((v - s) % total) + total) % total
  if (r >= total / 2) r -= total
  return r
}

export function buildRealCategories(products = []) {
  const grouped = new Map()
  for (const p of products) {
    const cat = (p.category || '').trim()
    if (!cat) continue
    if (!grouped.has(cat)) grouped.set(cat, [])
    grouped.get(cat).push(p)
  }

  const ordered = []
  for (const def of CATEGORY_DEFINITIONS) {
    const items = grouped.get(def.name)
    if (items && items.length > 0) {
      ordered.push({
        ...def,
        count: items.length,
        products: items,
        coverUrl: `/archive-cases/${def.slug}-cover.png`,
        spineUrl: `/archive-cases/${def.slug}-spine.png`
      })
      grouped.delete(def.name)
    }
  }

  // Include any additional live DB categories added later via Admin without hardcoding
  let extraIdx = ordered.length + 1
  for (const [catName, items] of grouped.entries()) {
    const slug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    ordered.push({
      name: catName,
      slug,
      collectionNo: String(extraIdx).padStart(2, '0'),
      shortLabel: catName.slice(0, 4).toUpperCase(),
      subtitle: 'ARCHIVE COLLECTION',
      description: `Curated ${catName} objects cataloged in real time from NOVORA inventory.`,
      count: items.length,
      products: items,
      coverUrl: items[0]?.image || `/archive-cases/electronics-cover.png`,
      spineUrl: `/archive-cases/electronics-spine.png`
    })
    extraIdx += 1
  }

  return ordered
}
