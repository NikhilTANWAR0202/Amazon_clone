import * as THREE from 'three'

/**
 * Procedural PBR CanvasTexture generator for architectural materials.
 * Zero external image/HDR fetches — strict CSP compliance & fast startup.
 */

function makeCanvas(size = 512) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  return { canvas, ctx: canvas.getContext('2d'), size }
}

function finalizeTexture(canvas, repeatX = 6, repeatY = 6, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.anisotropy = 4
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/** Warm honed limestone / travertine floor slabs (Concept 1: Solaris Pavilion) */
export function createTravertineFloorTextures() {
  const { canvas, ctx, size } = makeCanvas(512)
  ctx.fillStyle = '#e7dfd2'
  ctx.fillRect(0, 0, size, size)

  // Subtle horizontal sedimentary veins
  for (let i = 0; i < 160; i++) {
    const y = Math.random() * size
    const h = 1 + Math.random() * 4
    const alpha = 0.03 + Math.random() * 0.06
    ctx.fillStyle = i % 3 === 0 ? `rgba(165, 146, 120, ${alpha})` : `rgba(255, 250, 242, ${alpha})`
    ctx.fillRect(0, y, size, h)
  }

  // Large architectural slab grout grid (2x2 slabs per tile)
  ctx.strokeStyle = 'rgba(130, 114, 94, 0.28)'
  ctx.lineWidth = 3
  ctx.strokeRect(1.5, 1.5, size / 2 - 1.5, size / 2 - 1.5)
  ctx.strokeRect(size / 2, 1.5, size / 2 - 1.5, size / 2 - 1.5)
  ctx.strokeRect(1.5, size / 2, size / 2 - 1.5, size / 2 - 1.5)
  ctx.strokeRect(size / 2, size / 2, size / 2 - 1.5, size / 2 - 1.5)

  // Subtle brass micro-inlay along slab edge
  ctx.strokeStyle = 'rgba(184, 137, 76, 0.25)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, size / 2)
  ctx.lineTo(size, size / 2)
  ctx.stroke()

  return { map: finalizeTexture(canvas, 7, 10, true) }
}

/** Fluted warm white-oak vertical wood paneling (Concept 1: Solaris Pavilion) */
export function createFlutedOakTexture() {
  const { canvas, ctx, size } = makeCanvas(512)
  const slats = 16
  const slatW = size / slats

  for (let i = 0; i < slats; i++) {
    const x = i * slatW
    const grad = ctx.createLinearGradient(x, 0, x + slatW, 0)
    grad.addColorStop(0, '#8f6b46')
    grad.addColorStop(0.14, '#c7a47b')
    grad.addColorStop(0.55, '#d6b68d')
    grad.addColorStop(0.88, '#b48d62')
    grad.addColorStop(1, '#6f5031')
    ctx.fillStyle = grad
    ctx.fillRect(x, 0, slatW, size)

    // Subtle vertical wood grain
    ctx.fillStyle = 'rgba(92, 63, 35, 0.08)'
    for (let g = 0; g < 6; g++) {
      ctx.fillRect(x + 4 + Math.random() * (slatW - 8), 0, 1.2, size)
    }
  }
  return finalizeTexture(canvas, 6, 2, true)
}

/** Honed dark charcoal basalt architectural floor tiles (Concept 2: Obsidian Atelier) */
export function createBasaltFloorTextures() {
  const { canvas, ctx, size } = makeCanvas(512)
  ctx.fillStyle = '#191e28'
  ctx.fillRect(0, 0, size, size)

  // Mineral flecks and honed sheen variation
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 1 + Math.random() * 5
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(8,10,16,0.16)'
    ctx.fillRect(x, y, r * 2, r)
  }

  // Dark matte grout joints
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)'
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, size / 2 - 2, size / 2 - 2)
  ctx.strokeRect(size / 2, 2, size / 2 - 2, size / 2 - 2)
  ctx.strokeRect(2, size / 2, size / 2 - 2, size / 2 - 2)
  ctx.strokeRect(size / 2, size / 2, size / 2 - 2, size / 2 - 2)

  // Subtle metallic highlight next to grout
  ctx.strokeStyle = 'rgba(217, 119, 54, 0.14)'
  ctx.lineWidth = 1
  ctx.strokeRect(5, 5, size / 2 - 8, size / 2 - 8)

  return { map: finalizeTexture(canvas, 7, 10, true) }
}

/** Ribbed architectural obsidian wall panels (Concept 2: Obsidian Atelier) */
export function createRibbedObsidianTexture() {
  const { canvas, ctx, size } = makeCanvas(512)
  const ribs = 20
  const ribW = size / ribs
  for (let i = 0; i < ribs; i++) {
    const x = i * ribW
    const grad = ctx.createLinearGradient(x, 0, x + ribW, 0)
    grad.addColorStop(0, '#0e1118')
    grad.addColorStop(0.25, '#202634')
    grad.addColorStop(0.7, '#272f40')
    grad.addColorStop(1, '#0b0e14')
    ctx.fillStyle = grad
    ctx.fillRect(x, 0, ribW, size)
  }
  return finalizeTexture(canvas, 8, 2, true)
}

/** Pale speckled terrazzo daylight floor (Concept 3: Aero Atrium) */
export function createTerrazzoFloorTextures() {
  const { canvas, ctx, size } = makeCanvas(512)
  ctx.fillStyle = '#e7edf3'
  ctx.fillRect(0, 0, size, size)

  const chips = ['#cbd5e1', '#94a3b8', '#64748b', '#ffffff', '#3b82f6']
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const w = 2 + Math.random() * 6
    const h = 2 + Math.random() * 5
    const color = chips[i % 19 === 0 ? 4 : i % 4]
    ctx.fillStyle = color
    ctx.globalAlpha = i % 19 === 0 ? 0.22 : 0.45
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + w, y + h * 0.4)
    ctx.lineTo(x + w * 0.4, y + h)
    ctx.closePath()
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Clean hairline expansion joints
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)'
  ctx.lineWidth = 2
  ctx.strokeRect(1, 1, size - 2, size - 2)
  ctx.beginPath()
  ctx.moveTo(size / 2, 0)
  ctx.lineTo(size / 2, size)
  ctx.moveTo(0, size / 2)
  ctx.lineTo(size, size / 2)
  ctx.stroke()

  return { map: finalizeTexture(canvas, 8, 11, true) }
}

/** Clean ribbed architectural white concrete wall (Concept 3: Aero Atrium) */
export function createRibbedConcreteTexture() {
  const { canvas, ctx, size } = makeCanvas(512)
  ctx.fillStyle = '#eef2f6'
  ctx.fillRect(0, 0, size, size)
  const panels = 8
  const pw = size / panels
  for (let i = 0; i < panels; i++) {
    const x = i * pw
    const grad = ctx.createLinearGradient(x, 0, x + pw, 0)
    grad.addColorStop(0, '#d8e0e9')
    grad.addColorStop(0.12, '#f4f7fa')
    grad.addColorStop(0.88, '#edf2f7')
    grad.addColorStop(1, '#cfd9e4')
    ctx.fillStyle = grad
    ctx.fillRect(x, 0, pw, size)
  }
  return finalizeTexture(canvas, 6, 2, true)
}

/** Architectural plaque texture for 3D department signage (auto-fits width cleanly) */
export function createSignageTexture({ title, subtitle, bg, fg, accent }) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 192
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Architectural accent bar
  ctx.fillStyle = accent
  ctx.fillRect(0, canvas.height - 10, canvas.width, 10)
  ctx.fillRect(28, 36, 8, 106)

  const upperTitle = title.toUpperCase()
  let fontSize = 56
  ctx.font = `700 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  while (ctx.measureText(upperTitle).width > 670 && fontSize > 30) {
    fontSize -= 2
    ctx.font = `700 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  }

  ctx.fillStyle = fg
  ctx.textBaseline = 'middle'
  ctx.fillText(upperTitle, 56, 78)

  ctx.fillStyle = accent
  ctx.font = '600 25px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  ctx.fillText(subtitle.toUpperCase(), 56, 134, 670)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/** Crisp dimensional product display plaque for non-3D items (renders actual product photo when loaded) */
export function createProductDisplayCardTexture({
  title,
  brand,
  priceText,
  category,
  imageUrl = '',
  dark = false,
  accent = '#b8894c'
}) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 640
  const ctx = canvas.getContext('2d')

  const drawBase = (loadedImg = null) => {
    ctx.fillStyle = dark ? '#181e29' : '#fbf9f5'
    ctx.fillRect(0, 0, 512, 640)

    // Subtle architectural header stripe
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, 512, 14)

    // Framed studio artwork / product photograph window
    const fx = 36
    const fy = 44
    const fw = 440
    const fh = 356

    ctx.fillStyle = dark ? '#101520' : '#ebe4d8'
    ctx.fillRect(fx, fy, fw, fh)

    if (loadedImg) {
      // Cover-crop real product photo cleanly into the gallery frame
      const ir = loadedImg.width / Math.max(1, loadedImg.height)
      const fr = fw / fh
      let sx = 0
      let sy = 0
      let sw = loadedImg.width
      let sh = loadedImg.height
      if (ir > fr) {
        sw = loadedImg.height * fr
        sx = (loadedImg.width - sw) / 2
      } else {
        sh = loadedImg.width / fr
        sy = (loadedImg.height - sh) / 2
      }
      ctx.drawImage(loadedImg, sx, sy, sw, sh, fx, fy, fw, fh)
    } else {
      // Minimal geometric placeholder while photo loads
      const g = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh)
      g.addColorStop(0, dark ? '#1d2536' : '#e5ddd0')
      g.addColorStop(1, dark ? '#111622' : '#f4efe6')
      ctx.fillStyle = g
      ctx.fillRect(fx, fy, fw, fh)
      ctx.fillStyle = accent
      ctx.globalAlpha = 0.25
      ctx.beginPath()
      ctx.arc(fx + fw / 2, fy + fh / 2, 74, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(30,36,44,0.15)'
    ctx.lineWidth = 3
    ctx.strokeRect(fx, fy, fw, fh)

    // Category tag
    ctx.textAlign = 'left'
    ctx.fillStyle = accent
    ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillText((category || 'COLLECTION').toUpperCase(), 40, 442)

    // Product title (wrapped up to 2 lines)
    ctx.fillStyle = dark ? '#f4f1ea' : '#1b2028'
    ctx.font = '700 32px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    const words = String(title || 'Product').split(' ')
    let line1 = ''
    let line2 = ''
    for (const w of words) {
      if ((line1 + ' ' + w).trim().length <= 22) line1 = (line1 + ' ' + w).trim()
      else if ((line2 + ' ' + w).trim().length <= 22) line2 = (line2 + ' ' + w).trim()
    }
    ctx.fillText(line1, 40, 488, 432)
    if (line2) ctx.fillText(line2, 40, 526, 432)

    // Brand + Price
    ctx.fillStyle = dark ? '#9aa5b6' : '#64707d'
    ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillText(brand || 'NOVORA 3D', 40, 586, 220)

    ctx.fillStyle = dark ? '#ffffff' : '#11161e'
    ctx.font = '700 32px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(priceText, 472, 586)
  }

  drawBase(null)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true

  if (imageUrl && typeof Image !== 'undefined') {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        drawBase(img)
        tex.needsUpdate = true
      } catch {
        // ignore tainted canvas if remote server strips CORS headers
      }
    }
    img.src = imageUrl
  }

  return tex
}
