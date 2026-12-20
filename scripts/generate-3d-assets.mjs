/**
 * Offline 3D Asset Generator (runs at build/authoring time ONLY — NOT bundled in production).
 * Uses Sculta (GPL-3.0-or-later) strictly offline via its local WASM module to emit
 * static watertight binary glTF 2.0 (.glb) concept product models + studio PNG posters.
 *
 * Usage:
 *   SCULTA_REPO=/path/to/sculta node scripts/generate-3d-assets.mjs
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const repoRoot = path.resolve(__dirname, '..')
const modelsDir = path.join(repoRoot, 'client/public/models')
const postersDir = path.join(modelsDir, 'posters')

const defaultSculta = '/Users/nikhiltanwar/.gemini/antigravity/brain/1ee314a0-3429-4e3b-b303-3f7aeea9d7c6/scratch/repo_research/sculta'
const scultaPath = process.env.SCULTA_REPO || defaultSculta
const scultaMod = await import(pathToFileURL(path.join(scultaPath, 'lib/index.mjs')).href)

fs.mkdirSync(modelsDir, { recursive: true })
fs.mkdirSync(postersDir, { recursive: true })

const MODELS = [
  {
    id: 'headphones',
    title: 'Studio Over-Ear Headphones (3D Concept)',
    script: `
units("m")
smooth(45)
pivot("center")

# Padded metallic headband arch (0 deg = +X, 90 deg = +Z, 180 deg = -X)
headband = arc_tube(center=(0, 0, 0.025), rx=0.087, rz=0.096, start=4, end=176, r=0.0115) | mat("primary_body", color=(0.13, 0.16, 0.21), metallic=0.65, roughness=0.28) | unwrap()
cushion_top = arc_tube(center=(0, 0, 0.019), rx=0.079, rz=0.088, start=28, end=152, r=0.011) | mat("cushion", color=(0.10, 0.11, 0.13), metallic=0.05, roughness=0.78) | unwrap()

# Brushed aluminum slider yokes connecting arch ends cleanly into earcups
yoke_l = box(0.013, 0.022, 0.056, at=(-0.087, 0, 0.008)) | bevel(vertical, 0.003) | mat("accent_metal", color=(0.76, 0.78, 0.82), metallic=0.92, roughness=0.22) | unwrap()
yoke_r = box(0.013, 0.022, 0.056, at=(0.087, 0, 0.008)) | bevel(vertical, 0.003) | mat("accent_metal", color=(0.76, 0.78, 0.82), metallic=0.92, roughness=0.22) | unwrap()

# Sculpted acoustic earcups
cup_l = cyl(0.046, 0.028, segs=36, axis=x, at=(-0.088, 0, -0.024)) | bevel(outer_rim, 0.006, segs=2) | mat("primary_body", color=(0.13, 0.16, 0.21), metallic=0.65, roughness=0.28) | unwrap()
cup_r = cyl(0.046, 0.028, segs=36, axis=x, at=(0.088, 0, -0.024)) | bevel(outer_rim, 0.006, segs=2) | mat("primary_body", color=(0.13, 0.16, 0.21), metallic=0.65, roughness=0.28) | unwrap()

# Outer metallic trim rings
ring_l = torus(0.036, 0.0032, segs=36, rings=14) | rot(0, 90, 0) | move(-0.102, 0, -0.024) | mat("accent_trim", color=(0.85, 0.45, 0.12), metallic=0.88, roughness=0.24) | unwrap()
ring_r = torus(0.036, 0.0032, segs=36, rings=14) | rot(0, 90, 0) | move(0.102, 0, -0.024) | mat("accent_trim", color=(0.85, 0.45, 0.12), metallic=0.88, roughness=0.24) | unwrap()

# Plush leatherette ear cushions
pad_l = torus(0.038, 0.013, segs=36, rings=16) | rot(0, 90, 0) | move(-0.068, 0, -0.024) | mat("cushion", color=(0.09, 0.10, 0.12), metallic=0.04, roughness=0.82) | unwrap()
pad_r = torus(0.038, 0.013, segs=36, rings=16) | rot(0, 90, 0) | move(0.068, 0, -0.024) | mat("cushion", color=(0.09, 0.10, 0.12), metallic=0.04, roughness=0.82) | unwrap()
`
  },
  {
    id: 'smartwatch',
    title: 'Precision Smartwatch (3D Concept)',
    script: `
units("m")
smooth(45)
pivot("center")

# Chamfered watch chassis
case_body = box(0.042, 0.048, 0.012) | bevel(vertical, 0.009, segs=3) | bevel(top_rim, 0.002) | mat("primary_body", color=(0.18, 0.21, 0.26), metallic=0.88, roughness=0.24) | unwrap()

# Raised bezel ring & OLED glass face
bezel = box(0.038, 0.044, 0.003, at=(0, 0, 0.0065)) | bevel(vertical, 0.007, segs=3) | mat("accent_metal", color=(0.76, 0.78, 0.82), metallic=0.92, roughness=0.18) | unwrap()
screen = box(0.034, 0.040, 0.002, at=(0, 0, 0.0078)) | bevel(vertical, 0.005, segs=2) | mat("screen_glass", color=(0.04, 0.07, 0.11), metallic=0.15, roughness=0.06, emissive=(0.12, 0.26, 0.42), emissive_strength=0.45) | unwrap()

# Digital crown & side action button
crown = cyl(0.0042, 0.0045, segs=24, axis=x, at=(0.023, 0.009, 0.0005)) | mat("accent_trim", color=(0.86, 0.44, 0.12), metallic=0.88, roughness=0.22) | unwrap()
side_btn = box(0.003, 0.011, 0.004, at=(0.0218, -0.008, 0.0)) | bevel(all, 0.0008) | mat("accent_metal", color=(0.76, 0.78, 0.82), metallic=0.9, roughness=0.24) | unwrap()

# Fluoroelastomer watch bands (curved loop)
strap_top = box(0.026, 0.064, 0.0045, at=(0, 0.052, -0.002)) | bevel(all, 0.0014) | mat("strap", color=(0.14, 0.16, 0.20), metallic=0.02, roughness=0.76) | unwrap()
strap_bot = box(0.026, 0.064, 0.0045, at=(0, -0.052, -0.002)) | bevel(all, 0.0014) | mat("strap", color=(0.14, 0.16, 0.20), metallic=0.02, roughness=0.76) | unwrap()
clasp = box(0.030, 0.009, 0.007, at=(0, -0.062, -0.002)) | bevel(all, 0.0015) | mat("accent_metal", color=(0.78, 0.80, 0.84), metallic=0.92, roughness=0.20) | unwrap()
`
  },
  {
    id: 'laptop',
    title: 'Ultrabook Aluminum Laptop (3D Concept)',
    script: `
units("m")
smooth(40)
pivot("center")

# CNC unibody lower chassis
base = box(0.32, 0.22, 0.013, at=(0, 0, 0.0065)) | bevel(vertical, 0.010, segs=3) | bevel(top_rim, 0.0018) | mat("primary_body", color=(0.74, 0.77, 0.81), metallic=0.88, roughness=0.24) | unwrap()

# Recessed dark keyboard deck & precision trackpad
keyboard = box(0.265, 0.105, 0.0025, at=(0, 0.022, 0.0132)) | bevel(vertical, 0.003) | mat("keys", color=(0.10, 0.11, 0.14), metallic=0.08, roughness=0.68) | unwrap()
trackpad = box(0.115, 0.072, 0.0016, at=(0, -0.068, 0.0131)) | bevel(vertical, 0.004) | mat("accent_metal", color=(0.66, 0.69, 0.74), metallic=0.72, roughness=0.22) | unwrap()

# Barrel hinge
hinge = cyl(0.006, 0.23, segs=24, axis=x, at=(0, 0.104, 0.013)) | mat("keys", color=(0.12, 0.13, 0.16), metallic=0.35, roughness=0.45) | unwrap()

# Open display lid tilted cleanly back (~108 degrees)
lid = box(0.32, 0.008, 0.215) | bevel(sharp, 0.003) | rot(-16, 0, 0) | move(0, 0.138, 0.115) | mat("primary_body", color=(0.74, 0.77, 0.81), metallic=0.88, roughness=0.24) | unwrap()
display = box(0.298, 0.0025, 0.194) | rot(-16, 0, 0) | move(0, 0.134, 0.115) | mat("screen_glass", color=(0.05, 0.08, 0.14), metallic=0.12, roughness=0.08, emissive=(0.14, 0.28, 0.45), emissive_strength=0.48) | unwrap()
`
  },
  {
    id: 'speaker',
    title: 'Acoustic Smart Speaker (3D Concept)',
    script: `
units("m")
smooth(45)
pivot("center")

# Fabric acoustic barrel
body = cyl(0.068, 0.165, segs=44, at=(0, 0, 0.0825)) | bevel(outer_rim, 0.009, segs=3) | mat("primary_body", color=(0.18, 0.21, 0.27), metallic=0.12, roughness=0.84) | unwrap()

# Weighted anodized aluminum base foot
foot = cyl(0.062, 0.014, segs=40, at=(0, 0, 0.007)) | mat("accent_metal", color=(0.72, 0.75, 0.80), metallic=0.90, roughness=0.24) | unwrap()

# Recessed top control cap & glowing LED accent ring
top_cap = cyl(0.059, 0.006, segs=40, at=(0, 0, 0.166)) | mat("keys", color=(0.09, 0.10, 0.13), metallic=0.25, roughness=0.38) | unwrap()
led_ring = torus(0.056, 0.0026, segs=44, rings=14) | move(0, 0, 0.167) | mat("accent_trim", color=(0.90, 0.48, 0.14), metallic=0.4, roughness=0.25, emissive=(0.90, 0.46, 0.12), emissive_strength=0.95) | unwrap()

# Acoustic tweeter dome badge
center_btn = cyl(0.015, 0.004, segs=28, at=(0, 0, 0.170)) | mat("accent_metal", color=(0.76, 0.79, 0.83), metallic=0.88, roughness=0.22) | unwrap()
`
  },
  {
    id: 'smartphone',
    title: 'Flagship Pro Smartphone (3D Concept)',
    script: `
units("m")
smooth(45)
pivot("center")

# Titanium chamfered unibody frame
frame = box(0.075, 0.0085, 0.156) | bevel(sharp, 0.003, segs=2) | mat("primary_body", color=(0.20, 0.23, 0.28), metallic=0.86, roughness=0.24) | unwrap()

# Front edge-to-edge OLED glass display
screen = box(0.069, 0.0018, 0.148, at=(0, -0.0042, 0)) | bevel(sharp, 0.0007) | mat("screen_glass", color=(0.04, 0.07, 0.12), metallic=0.14, roughness=0.06, emissive=(0.15, 0.28, 0.46), emissive_strength=0.45) | unwrap()

# Rear precision camera plateau
cam_island = box(0.032, 0.0038, 0.034, at=(-0.016, 0.0056, 0.048)) | bevel(sharp, 0.0014) | mat("accent_metal", color=(0.27, 0.30, 0.36), metallic=0.82, roughness=0.20) | unwrap()

# Triple optical camera rings
lens_1 = cyl(0.0068, 0.0032, segs=28, axis=y, at=(-0.023, 0.0076, 0.056)) | mat("accent_trim", color=(0.82, 0.45, 0.15), metallic=0.90, roughness=0.18) | unwrap()
lens_2 = cyl(0.0068, 0.0032, segs=28, axis=y, at=(-0.023, 0.0076, 0.040)) | mat("accent_trim", color=(0.82, 0.45, 0.15), metallic=0.90, roughness=0.18) | unwrap()
lens_3 = cyl(0.0068, 0.0032, segs=28, axis=y, at=(-0.009, 0.0076, 0.048)) | mat("accent_trim", color=(0.82, 0.45, 0.15), metallic=0.90, roughness=0.18) | unwrap()

# Side power & volume buttons
btn_pwr = box(0.0024, 0.0032, 0.018, at=(0.038, 0, 0.016)) | mat("accent_metal", color=(0.76, 0.79, 0.83), metallic=0.90, roughness=0.22) | unwrap()
btn_vol = box(0.0024, 0.0032, 0.024, at=(-0.038, 0, 0.024)) | mat("accent_metal", color=(0.76, 0.79, 0.83), metallic=0.90, roughness=0.22) | unwrap()
`
  }
]

const engine = await scultaMod.loadSculta()
const manifest = []

for (const m of MODELS) {
  const session = engine.createSession()
  const res = session.eval(m.script, { strict: true })
  const glbBytes = session.exportSceneBytes('glb')
  const pngBytes = session.exportViewPngBytes({ scene: true, size: 640, view: 'iso', transparent: true, labels: false })
  session.free?.()

  const glbPath = path.join(modelsDir, `${m.id}.glb`)
  const posterPath = path.join(postersDir, `${m.id}.png`)
  fs.writeFileSync(glbPath, Buffer.from(glbBytes))
  fs.writeFileSync(posterPath, Buffer.from(pngBytes))

  // Parse glTF JSON chunk to inspect mesh/triangle/material stats
  const buf = Buffer.from(glbBytes)
  const jsonLen = buf.readUInt32LE(12)
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'))
  let totalTris = 0
  for (const mesh of gltf.meshes || []) {
    for (const prim of mesh.primitives || []) {
      if (prim.indices !== undefined) {
        totalTris += (gltf.accessors[prim.indices]?.count || 0) / 3
      }
    }
  }
  const info = {
    id: m.id,
    title: m.title,
    modelUrl: `/models/${m.id}.glb`,
    posterUrl: `/models/posters/${m.id}.png`,
    sizeBytes: buf.length,
    sizeKB: Number((buf.length / 1024).toFixed(1)),
    triangles: Math.round(totalTris),
    meshes: (gltf.meshes || []).length,
    materials: (gltf.materials || []).map((mt) => mt.name),
    generator: gltf.asset?.generator || 'sculta'
  }
  manifest.push(info)
  console.log(`OK ${m.id}.glb -> ${info.sizeKB} KB, ${info.triangles} tris, ${info.meshes} meshes, mats=[${info.materials.join(',')}]`)
}

fs.writeFileSync(path.join(modelsDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
console.log(`\nGenerated ${manifest.length} watertight GLB models + studio PNG posters.`)
