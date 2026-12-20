import * as THREE from 'three'

/**
 * Procedural PBR Textures — NOVORA 3D Champagne Edition
 * Locked palette: Warm Ivory (#F4F0E8), Limestone (#DED5C5), Champagne (#B79B76),
 * Brushed Bronze (#806448), Warm Charcoal (#292622), Soft Sand (#E8DFD1), Border (#D0C2AF).
 */

function makeCanvas(size = 512) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  return { canvas, ctx: canvas.getContext('2d'), size }
}

function toRepeatTexture(canvas, rx = 6, ry = 6, isSRGB = true) {
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(rx, ry)
  tex.anisotropy = 4
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/** Natural Honed Limestone Ashlar Flooring (albedo + subtle roughness variation) */
export function createLimestoneFloorSet() {
  const { canvas, ctx, size } = makeCanvas(512)
  const { canvas: rCanvas, ctx: rCtx } = makeCanvas(512)

  // Base warm limestone
  ctx.fillStyle = '#E6DDD0'
  ctx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#6B6B6B' // ~0.42 base roughness
  rCtx.fillRect(0, 0, size, size)

  // Subtle individual stone slab tonal variation (2x2 large honed blocks)
  const slabs = [
    [0, 0, size / 2, size / 2, '#EAE2D5', '#626262'],
    [size / 2, 0, size / 2, size / 2, '#E2D8C8', '#707070'],
    [0, size / 2, size / 2, size / 2, '#E4DACB', '#6A6A6A'],
    [size / 2, size / 2, size / 2, size / 2, '#ECE5D8', '#5D5D5D']
  ]
  for (const [x, y, w, h, col, rCol] of slabs) {
    ctx.fillStyle = col
    ctx.fillRect(x, y, w, h)
    rCtx.fillStyle = rCol
    rCtx.fillRect(x, y, w, h)
  }

  // Organic sedimentary travertine mineral veining
  for (let i = 0; i < 220; i++) {
    const y = Math.random() * size
    const h = 1 + Math.random() * 3.5
    const a = 0.025 + Math.random() * 0.045
    ctx.fillStyle = i % 2 === 0 ? `rgba(183, 155, 118, ${a})` : `rgba(255, 252, 246, ${a * 1.3})`
    ctx.fillRect(0, y, size, h)

    rCtx.fillStyle = i % 2 === 0 ? 'rgba(145, 145, 145, 0.14)' : 'rgba(70, 70, 70, 0.12)'
    rCtx.fillRect(0, y, size, h)
  }

  // Soft stone mineral pores
  for (let i = 0; i < 380; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    ctx.fillStyle = 'rgba(128, 100, 72, 0.035)'
    ctx.fillRect(x, y, 2 + Math.random() * 5, 1.5)
  }

  // Hairline honed stone mortar seams (#D0C2AF)
  ctx.strokeStyle = 'rgba(176, 159, 136, 0.42)'
  ctx.lineWidth = 2.5
  ctx.strokeRect(1.25, 1.25, size / 2 - 1.25, size / 2 - 1.25)
  ctx.strokeRect(size / 2, 1.25, size / 2 - 1.25, size / 2 - 1.25)
  ctx.strokeRect(1.25, size / 2, size / 2 - 1.25, size / 2 - 1.25)
  ctx.strokeRect(size / 2, size / 2, size / 2 - 1.25, size / 2 - 1.25)

  // Mortar joints are matte (higher roughness)
  rCtx.strokeStyle = '#D8D8D8'
  rCtx.lineWidth = 4
  rCtx.strokeRect(1.5, 1.5, size / 2 - 1.5, size / 2 - 1.5)
  rCtx.strokeRect(size / 2, 1.5, size / 2 - 1.5, size / 2 - 1.5)
  rCtx.strokeRect(1.5, size / 2, size / 2 - 1.5, size / 2 - 1.5)
  rCtx.strokeRect(size / 2, size / 2, size / 2 - 1.5, size / 2 - 1.5)

  return {
    map: toRepeatTexture(canvas, 8, 11, true),
    roughnessMap: toRepeatTexture(rCanvas, 8, 11, false)
  }
}

/** Troweled Warm Ivory Architectural Limewash Plaster (smooth luxury walls, NO wood stripes) */
export function createVenetianPlasterTexture() {
  const { canvas, ctx, size } = makeCanvas(512)
  ctx.fillStyle = '#F2ECE2'
  ctx.fillRect(0, 0, size, size)

  // Soft cloudy trowel passes in warm ivory & soft sand
  for (let i = 0; i < 95; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 38 + Math.random() * 110
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r)
    if (i % 2 === 0) {
      grad.addColorStop(0, 'rgba(222, 213, 197, 0.14)')
      grad.addColorStop(1, 'rgba(222, 213, 197, 0)')
    } else {
      grad.addColorStop(0, 'rgba(255, 253, 249, 0.16)')
      grad.addColorStop(1, 'rgba(255, 253, 249, 0)')
    }
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  return toRepeatTexture(canvas, 5, 3, true)
}

/** Selective Natural Light-Oak Fluting (ONLY for recessed feature alcoves & curved counter apron) */
export function createSelectiveFlutedOakTexture() {
  const { canvas, ctx, size } = makeCanvas(512)
  const slats = 18
  const sw = size / slats

  for (let i = 0; i < slats; i++) {
    const x = i * sw
    const g = ctx.createLinearGradient(x, 0, x + sw, 0)
    g.addColorStop(0, '#B09878')
    g.addColorStop(0.18, '#D7C5AA')
    g.addColorStop(0.55, '#E4D6C0')
    g.addColorStop(0.86, '#C8B294')
    g.addColorStop(1, '#9E8566')
    ctx.fillStyle = g
    ctx.fillRect(x, 0, sw, size)
  }

  return toRepeatTexture(canvas, 4, 1.5, true)
}

/** Refined Champagne Edition Architectural Signage (Editorial Serif, Warm Ivory + Bronze) */
export function createChampagneSignTexture({ title, subtitle, dark = false }) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 224
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = dark ? '#292622' : '#F4F0E8'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Hairline architectural border & champagne rule
  ctx.strokeStyle = dark ? '#806448' : '#D0C2AF'
  ctx.lineWidth = 4
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16)

  ctx.fillStyle = '#B79B76'
  ctx.fillRect(44, canvas.height - 26, canvas.width - 88, 3)

  // Wide-tracked editorial serif headline
  const tracked = title.toUpperCase().split('').join('\u200A')
  let fs = 54
  ctx.font = `500 ${fs}px Didot, "Iowan Old Style", Georgia, serif`
  while (ctx.measureText(tracked).width > 900 && fs > 30) {
    fs -= 2
    ctx.font = `500 ${fs}px Didot, "Iowan Old Style", Georgia, serif`
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = dark ? '#F4F0E8' : '#292622'
  ctx.fillText(tracked, canvas.width / 2, 86)

  ctx.fillStyle = dark ? '#B79B76' : '#806448'
  ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText(subtitle.toUpperCase(), canvas.width / 2, 152, 880)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/** Framed Studio Gallery Card for Non-3D Database Products (renders real /studio-assets/*.png) */
export function createGalleryFrameTexture({ title, brand, priceText, category, imageUrl = '' }) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 660
  const ctx = canvas.getContext('2d')

  const renderCard = (img = null) => {
    // Warm ivory architectural mat board
    ctx.fillStyle = '#F7F3EC'
    ctx.fillRect(0, 0, 512, 660)

    // Subtle champagne top reveal line
    ctx.fillStyle = '#B79B76'
    ctx.fillRect(0, 0, 512, 8)

    // Recessed studio image window
    const fx = 34
    const fy = 36
    const fw = 444
    const fh = 420
    ctx.fillStyle = '#EAE2D5'
    ctx.fillRect(fx, fy, fw, fh)

    if (img) {
      const ir = img.width / Math.max(1, img.height)
      const fr = fw / fh
      let sx = 0
      let sy = 0
      let sw = img.width
      let sh = img.height
      if (ir > fr) {
        sw = img.height * fr
        sx = (img.width - sw) / 2
      } else {
        sh = img.width / fr
        sy = (img.height - sh) / 2
      }
      ctx.drawImage(img, sx, sy, sw, sh, fx, fy, fw, fh)
    }

    ctx.strokeStyle = '#D0C2AF'
    ctx.lineWidth = 2
    ctx.strokeRect(fx, fy, fw, fh)

    // Category caption
    ctx.textAlign = 'left'
    ctx.fillStyle = '#806448'
    ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillText((category || 'COLLECTION').toUpperCase(), 36, 492)

    // Product title (clean 2-line wrap)
    ctx.fillStyle = '#292622'
    ctx.font = '600 28px Georgia, "Iowan Old Style", serif'
    const words = String(title || 'Product').split(' ')
    let l1 = ''
    let l2 = ''
    for (const w of words) {
      if ((l1 + ' ' + w).trim().length <= 24) l1 = (l1 + ' ' + w).trim()
      else if ((l2 + ' ' + w).trim().length <= 24) l2 = (l2 + ' ' + w).trim()
    }
    ctx.fillText(l1, 36, 534, 440)
    if (l2) ctx.fillText(l2, 36, 568, 440)

    // Brand & Tabular Price
    ctx.fillStyle = '#6B6257'
    ctx.font = '500 21px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillText(brand || 'NOVORA', 36, 620, 220)

    ctx.fillStyle = '#292622'
    ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(priceText, 476, 620)
  }

  renderCard(null)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true

  if (imageUrl && typeof Image !== 'undefined') {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        renderCard(img)
        tex.needsUpdate = true
      } catch {
        // ignore CORS taint
      }
    }
    img.src = imageUrl
  }

  return tex
}
