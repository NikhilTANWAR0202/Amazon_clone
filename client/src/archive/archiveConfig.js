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
 * Technical Blueprint & Verified Manufacturer Specification Registry
 * Strictly distinguishes VERIFIED official specs from ESTIMATED modeling tolerances.
 */
export const PRODUCT_BLUEPRINTS = {
  headphones: {
    match: /wh-1000|headphone/i,
    modelNumber: 'SONY WH-1000XM6',
    slug: 'headphones',
    accuracyBadge: 'Blueprint-Rebuilt · Khronos 3DC 1:1m',
    disclaimer:
      'Original modeling reference sheet derived from Sony India official specifications and product photography. Exterior mm are labeled estimates; not an official manufacturer CAD drawing.',
    views: [
      { id: 'front', label: 'Front Elevation', url: '/blueprints/headphones/blueprint-front.svg' },
      { id: 'side', label: 'Left Side Profile', url: '/blueprints/headphones/blueprint-side.svg' },
      { id: 'top', label: 'Top Plan View', url: '/blueprints/headphones/blueprint-top.svg' }
    ],
    referenceSheetUrl: '/blueprints/headphones/reference-sheet.webp',
    sourceUrl: 'https://www.sony.co.in/electronics/support/wireless-headphones-bluetooth-headphones/wh-1000xm6/specifications',
    sourceLabel: 'Sony India Official Specifications',
    specs: [
      { label: 'Weight', value: 'Approx. 254 g', status: 'VERIFIED' },
      { label: 'Driver Unit', value: '30 mm Dome (Carbon Fiber)', status: 'VERIFIED' },
      { label: 'Folding Hinge', value: 'Inward-folding + 90° swivel-flat metal knuckles', status: 'VERIFIED' },
      { label: 'Connectivity', value: 'Bluetooth 5.3 · USB-C · 3.5 mm stereo jack', status: 'VERIFIED' },
      { label: 'Overall Height × Width', value: '~202 × 176 mm (unfolded)', status: 'ESTIMATED' },
      { label: 'Oval Earcup Shell', value: '~96 × 78 × 44 mm (with cushion)', status: 'ESTIMATED' },
      { label: 'GLB Mesh Budget', value: '9,184 tris · 30 meshes · 456.7 KB', status: 'AUDITED' }
    ],
    components: [
      'Wider asymmetric padded headband arch',
      'Inward-folding machined metal hinge knuckles',
      'Contoured oval earcup shells + 12-mic beamforming apertures',
      'Left cup: Recessed circular Power/BT, NC/AMB button, 3.5 mm jack',
      'Right cup: Capacitive touch faceplate + USB-C PD charging port'
    ]
  },
  smartphone: {
    match: /iphone 16 pro|iphone|galaxy|oneplus|smartphone/i,
    modelNumber: 'APPLE IPHONE 16 PRO',
    slug: 'smartphone',
    accuracyBadge: 'Blueprint-Rebuilt · Exact Apple Dimensions',
    disclaimer:
      'Outer chassis dimensions (149.6 × 71.5 × 8.25 mm) and weight (199 g) are verified against Apple official technical specifications. Camera plateau tolerances are labeled estimates.',
    views: [
      { id: 'front', label: 'Front & Rear', url: '/blueprints/smartphone/blueprint-front.svg' },
      { id: 'side', label: 'Titanium Rails', url: '/blueprints/smartphone/blueprint-side.svg' },
      { id: 'top', label: 'Bottom USB-C & Top', url: '/blueprints/smartphone/blueprint-top.svg' }
    ],
    referenceSheetUrl: '/blueprints/smartphone/reference-sheet.webp',
    sourceUrl: 'https://www.apple.com/iphone-16-pro/specs/',
    sourceLabel: 'Apple Official Technical Specs',
    specs: [
      { label: 'Height', value: '149.6 mm', status: 'VERIFIED' },
      { label: 'Width', value: '71.5 mm', status: 'VERIFIED' },
      { label: 'Body Depth', value: '8.25 mm (Grade 5 Titanium)', status: 'VERIFIED' },
      { label: 'Weight', value: '199 g', status: 'VERIFIED' },
      { label: 'Display', value: '6.3-inch Super Retina XDR OLED · Dynamic Island', status: 'VERIFIED' },
      { label: 'Camera Control', value: 'Flush sapphire-crystal button (lower-right rail)', status: 'VERIFIED' },
      { label: 'Camera Plateau / Total Depth', value: '~35.5 × 36.8 mm · ~12.6 mm at lens ring', status: 'ESTIMATED' },
      { label: 'GLB Mesh Budget', value: '2,556 tris · 31 meshes · 192.5 KB (71.5×149.6×8.2 mm)', status: 'AUDITED' }
    ],
    components: [
      'Grade 5 Titanium micro-contoured perimeter rails',
      '6.3-inch Ceramic Shield display with Dynamic Island',
      'Lower-right flush sapphire Camera Control + Side button',
      'Left rail: Action Button + Volume Up / Down',
      'Rear triple-lens Pro plateau (48MP + 48MP + 5× Telephoto) + LiDAR + Flash',
      'Bottom USB-C (USB 3, 10Gb/s) + stereo acoustic perforations'
    ]
  },
  laptop: {
    match: /macbook air|macbook|laptop|xps|pavilion/i,
    modelNumber: 'APPLE MACBOOK AIR 13" (M4)',
    slug: 'laptop',
    accuracyBadge: 'Blueprint-Rebuilt · Exact Apple Dimensions',
    disclaimer:
      'Outer chassis width (304.1 mm), depth (215.0 mm), closed height (11.3 mm), weight (1.24 kg), and port layout are Apple-verified. Internal lid/base split and trackpad sizes are labeled estimates.',
    views: [
      { id: 'front', label: 'Front & Closed', url: '/blueprints/laptop/blueprint-front.svg' },
      { id: 'side', label: 'Side Ports & Hinge', url: '/blueprints/laptop/blueprint-side.svg' },
      { id: 'top', label: 'Top Deck Plan', url: '/blueprints/laptop/blueprint-top.svg' }
    ],
    referenceSheetUrl: '/blueprints/laptop/reference-sheet.webp',
    sourceUrl: 'https://www.apple.com/macbook-air/specs/',
    sourceLabel: 'Apple Official Technical Specs',
    specs: [
      { label: 'Width', value: '304.1 mm', status: 'VERIFIED' },
      { label: 'Depth', value: '215.0 mm', status: 'VERIFIED' },
      { label: 'Closed Height', value: '11.3 mm (uniform flat slab)', status: 'VERIFIED' },
      { label: 'Weight', value: '1.24 kg (fanless CNC aluminum)', status: 'VERIFIED' },
      { label: 'Display', value: '13.6-inch Liquid Retina · 12MP Center Stage notch', status: 'VERIFIED' },
      { label: 'Left / Right Ports', value: 'MagSafe 3 + 2× Thunderbolt 4 / 3.5 mm jack', status: 'VERIFIED' },
      { label: 'Base / Lid Split & Trackpad', value: '~7.5 mm base · ~3.8 mm lid · ~124×80 mm pad', status: 'ESTIMATED' },
      { label: 'GLB Mesh Budget', value: '1,884 tris · 30 meshes · 178.6 KB (304.1×215.0 mm)', status: 'AUDITED' }
    ],
    components: [
      'Uniform CNC anodized aluminum unibody (zero side fan vents)',
      'Left edge: Recessed MagSafe 3 + 2× Thunderbolt 4 (USB-C)',
      'Right edge: 3.5 mm high-impedance headphone jack',
      'Black anodized Magic Keyboard well + full-height Fn row + Touch ID ring',
      'Centered Force Touch glass trackpad + front thumb opening scoop',
      'Articulated 13.6-inch display lid with centered 12MP camera notch'
    ]
  }
}

export function getProductBlueprint(product) {
  if (!product) return null
  const hay = `${product.title || ''} ${product.name || ''} ${product.model3d?.modelUrl || ''}`
  for (const entry of Object.values(PRODUCT_BLUEPRINTS)) {
    if (entry.match.test(hay)) return entry
  }
  return null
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
