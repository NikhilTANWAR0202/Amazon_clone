import * as THREE from 'three'

/**
 * Procedural Architectural Material & Studio Screen Library — NOVORA 3D (Obsidian Gold)
 * Zero external image/HDR downloads; crisp PBR stone, smoked walnut, dark architectural signage,
 * dark gallery frames, and live illuminated OLED display textures for laptops/phones/watches.
 */

export function createLimestoneFloorSet() {
  const size = 512
  const albedo = document.createElement('canvas')
  albedo.width = size
  albedo.height = size
  const actx = albedo.getContext('2d')

  const rough = document.createElement('canvas')
  rough.width = size
  rough.height = size
  const rctx = rough.getContext('2d')

  // Honed dark basalt stone base (#141518)
  actx.fillStyle = '#15161A'
  actx.fillRect(0, 0, size, size)
  rctx.fillStyle = '#525252'
  rctx.fillRect(0, 0, size, size)

  const rows = 4
  const cols = 2
  const tileH = size / rows
  const tileW = size / cols

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (tileW * 0.5)
    for (let c = -1; c <= cols; c++) {
      const x = c * tileW + offset
      const y = r * tileH
      const shade = 20 + ((r * 7 + (c + 2) * 13) % 9)
      actx.fillStyle = `rgb(${shade}, ${shade}, ${shade + 2})`
      actx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4)

      // Subtle mineral veining in warm charcoal
      actx.strokeStyle = 'rgba(197, 165, 114, 0.045)'
      actx.lineWidth = 1.4
      actx.beginPath()
      actx.moveTo(x + 12, y + tileH * 0.25)
      actx.bezierCurveTo(
        x + tileW * 0.35,
        y + tileH * 0.6,
        x + tileW * 0.65,
        y + tileH * 0.18,
        x + tileW - 14,
        y + tileH * 0.72
      )
      actx.stroke()

      // Fine matte grout lines
      actx.strokeStyle = '#090A0C'
      actx.lineWidth = 3
      actx.strokeRect(x + 1, y + 1, tileW - 2, tileH - 2)

      const rv = 66 + ((r * 11 + (c + 3) * 17) % 24)
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`
      rctx.fillRect(x + 3, y + 3, tileW - 6, tileH - 6)
    }
  }

  const map = new THREE.CanvasTexture(albedo)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(9, 12)
  map.colorSpace = THREE.SRGBColorSpace

  const roughnessMap = new THREE.CanvasTexture(rough)
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(9, 12)

  return { map, roughnessMap }
}

export function createVenetianPlasterTexture() {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  // Matte obsidian-graphite architectural limewash (#141518)
  ctx.fillStyle = '#15161A'
  ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < 60; i++) {
    const x = ((i * 89) % size)
    const y = ((i * 61) % size)
    const rad = 75 + (i % 5) * 28
    const g = ctx.createRadialGradient(x, y, 8, x, y, rad)
    const light = i % 2 === 0
    g.addColorStop(0, light ? 'rgba(42, 40, 38, 0.28)' : 'rgba(8, 9, 11, 0.30)')
    g.addColorStop(1, 'rgba(20, 21, 24, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 3)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createSelectiveFlutedOakTexture() {
  const w = 512
  const h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  // Smoked walnut & dark bronze architectural fluting (selective accent ONLY)
  const flutes = 28
  const fw = w / flutes
  for (let i = 0; i < flutes; i++) {
    const x = i * fw
    const g = ctx.createLinearGradient(x, 0, x + fw, 0)
    g.addColorStop(0.0, '#12100E')
    g.addColorStop(0.24, '#2C2620')
    g.addColorStop(0.50, '#3D342A')
    g.addColorStop(0.76, '#28221D')
    g.addColorStop(1.0, '#100F0D')
    ctx.fillStyle = g
    ctx.fillRect(x, 0, fw + 0.5, h)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 1)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createChampagneSignTexture({ title, subtitle = '' }) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 220
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#141518'
  ctx.fillRect(0, 0, 1024, 220)

  // Thin brushed champagne-gold architectural frame
  ctx.strokeStyle = '#806747'
  ctx.lineWidth = 4
  ctx.strokeRect(14, 14, 996, 192)
  ctx.strokeStyle = 'rgba(197, 165, 114, 0.35)'
  ctx.lineWidth = 1.5
  ctx.strokeRect(24, 24, 976, 172)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#E8E1D6'
  const spaced = String(title || '').toUpperCase().split('').join(' ')
  let fontSize = 48
  ctx.font = `500 ${fontSize}px Didot, "Bodoni 72", Georgia, serif`
  while (ctx.measureText(spaced).width > 900 && fontSize > 26) {
    fontSize -= 2
    ctx.font = `500 ${fontSize}px Didot, "Bodoni 72", Georgia, serif`
  }
  ctx.fillText(spaced, 512, subtitle ? 92 : 112)

  if (subtitle) {
    ctx.fillStyle = '#C5A572'
    ctx.font = '600 21px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillText(String(subtitle).toUpperCase(), 512, 152)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createExhibitionPlaqueTexture({ badge = 'Featured', title = '', priceText = '' }) {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 200
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#121316'
  ctx.fillRect(0, 0, 640, 200)
  ctx.strokeStyle = '#C5A572'
  ctx.lineWidth = 3
  ctx.strokeRect(10, 10, 620, 180)

  // Honest Bestseller / Featured badge pill
  const isBestseller = badge.toLowerCase() === 'bestseller'
  ctx.fillStyle = isBestseller ? '#C5A572' : '#292724'
  ctx.fillRect(28, 26, 172, 34)
  ctx.strokeStyle = '#806747'
  ctx.lineWidth = 1.5
  ctx.strokeRect(28, 26, 172, 34)

  ctx.fillStyle = isBestseller ? '#08090B' : '#C5A572'
  ctx.font = '700 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(badge.toUpperCase(), 114, 44)

  // Product title & real price
  ctx.textAlign = 'left'
  ctx.fillStyle = '#E8E1D6'
  ctx.font = '600 30px Didot, Georgia, serif'
  const shortTitle = title.length > 30 ? `${title.slice(0, 29)}…` : title
  ctx.fillText(shortTitle, 28, 108)

  ctx.fillStyle = '#C5A572'
  ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText(priceText, 28, 156)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#A7A19A'
  ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText('CLICK TO INSPECT →', 610, 156)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/**
 * Original High-Resolution OLED Screen Art for 3D Laptops, Smartphones & Smartwatches
 * Uses symmetric luxury golden wave & geometric studio art (UV-orientation invariant across any box face!).
 */
export function createDeviceScreenTexture(kind = 'laptop') {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  // Deep obsidian OLED base with warm amber-gold center bloom
  const bg = ctx.createRadialGradient(256, 256, 18, 256, 256, 360)
  bg.addColorStop(0, '#3D3120')
  bg.addColorStop(0.38, '#201B15')
  bg.addColorStop(0.75, '#111216')
  bg.addColorStop(1, '#08090C')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 512, 512)

  // Symmetric sweeping champagne-gold silk ribbons (resembles luxury OLED keynote wallpapers)
  for (let i = 0; i < 8; i++) {
    const offset = (i - 3.5) * 34
    const grad = ctx.createLinearGradient(0, 256 + offset, 512, 256 - offset)
    grad.addColorStop(0, 'rgba(128, 103, 71, 0.08)')
    grad.addColorStop(0.3, 'rgba(197, 165, 114, 0.55)')
    grad.addColorStop(0.5, 'rgba(245, 229, 198, 0.78)')
    grad.addColorStop(0.7, 'rgba(197, 165, 114, 0.55)')
    grad.addColorStop(1, 'rgba(128, 103, 71, 0.08)')
    ctx.strokeStyle = grad
    ctx.lineWidth = 10 - Math.abs(i - 3.5) * 1.4
    ctx.beginPath()
    ctx.moveTo(-20, 256 + offset * 1.6)
    ctx.bezierCurveTo(160, 120 + offset, 352, 392 - offset, 532, 256 - offset * 1.6)
    ctx.stroke()
  }

  // Concentric symmetric brushed-gold architectural medallion emblem at center
  const radii = kind === 'smartwatch' ? [168, 126, 78] : kind === 'smartphone' ? [144, 102, 56] : [132, 92, 48]
  radii.forEach((rad, idx) => {
    ctx.strokeStyle = idx === 0 ? 'rgba(226, 196, 146, 0.72)' : 'rgba(197, 165, 114, 0.42)'
    ctx.lineWidth = idx === 0 ? 4 : 2
    ctx.beginPath()
    ctx.arc(256, 256, rad, 0, Math.PI * 2)
    ctx.stroke()
  })

  // Symmetric 12-tick radial studio compass / chronograph indices
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2
    const r0 = radii[0] - (i % 3 === 0 ? 18 : 10)
    const r1 = radii[0] - 2
    ctx.strokeStyle = i % 3 === 0 ? '#F2E3C6' : '#C5A572'
    ctx.lineWidth = i % 3 === 0 ? 4 : 2
    ctx.beginPath()
    ctx.moveTo(256 + Math.cos(ang) * r0, 256 + Math.sin(ang) * r0)
    ctx.lineTo(256 + Math.cos(ang) * r1, 256 + Math.sin(ang) * r1)
    ctx.stroke()
  }

  // Subtle corner frame hairlines
  ctx.strokeStyle = 'rgba(197, 165, 114, 0.35)'
  ctx.lineWidth = 3
  ctx.strokeRect(18, 18, 476, 476)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createGalleryFrameTexture({ title, brand, priceText, category, imageUrl }) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 640
  const ctx = canvas.getContext('2d')

  const drawFrame = (loadedImg = null) => {
    // Dark obsidian luxury gallery plate (#141518)
    ctx.fillStyle = '#141518'
    ctx.fillRect(0, 0, 512, 640)

    ctx.strokeStyle = '#806747'
    ctx.lineWidth = 4
    ctx.strokeRect(12, 12, 488, 616)

    // Recessed artwork mat
    ctx.fillStyle = '#1C1B19'
    ctx.fillRect(30, 30, 452, 412)
    ctx.strokeStyle = '#35312B'
    ctx.lineWidth = 2
    ctx.strokeRect(30, 30, 452, 412)

    if (loadedImg) {
      const pad = 12
      const boxW = 452 - pad * 2
      const boxH = 412 - pad * 2
      const scale = Math.min(boxW / loadedImg.width, boxH / loadedImg.height)
      const dw = loadedImg.width * scale
      const dh = loadedImg.height * scale
      ctx.drawImage(loadedImg, 30 + (452 - dw) / 2, 30 + (412 - dh) / 2, dw, dh)
    }

    ctx.fillStyle = '#C5A572'
    ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(String(category || 'COLLECTION').toUpperCase(), 34, 476)

    ctx.fillStyle = '#E8E1D6'
    ctx.font = '600 24px Didot, Georgia, serif'
    const words = String(title || '').split(' ')
    let line1 = ''
    let line2 = ''
    for (const w of words) {
      if ((`${line1} ${w}`).trim().length <= 24) line1 = `${line1} ${w}`.trim()
      else if ((`${line2} ${w}`).trim().length <= 24) line2 = `${line2} ${w}`.trim()
    }
    ctx.fillText(line1, 34, 514)
    if (line2) ctx.fillText(line2, 34, 544)

    ctx.fillStyle = '#35312B'
    ctx.fillRect(34, 566, 444, 1.5)

    ctx.fillStyle = '#A7A19A'
    ctx.font = '500 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillText(brand || 'NOVORA 3D', 34, 598)

    ctx.fillStyle = '#C5A572'
    ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(priceText || '', 478, 598)
  }

  drawFrame(null)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4

  if (imageUrl) {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      drawFrame(img)
      tex.needsUpdate = true
    }
    img.src = imageUrl
  }

  return tex
}
