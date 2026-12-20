/**
 * Offline 3D Asset Generator — NOVORA 3D Champagne Edition
 * Runs at authoring time ONLY (Sculta GPL-3.0-or-later is NEVER bundled in production).
 * Emits upgraded, high-detail watertight binary glTF 2.0 (.glb) hardware concept models
 * and transparent 640x640 studio PNG posters.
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
    title: 'Studio Reference Headphones (Illustrative 3D Concept)',
    script: `
units("m")
smooth(50)
pivot("center")

# Multi-layered acoustic headband: brushed satin outer band + stitched plush leather inner cushion
headband_outer = arc_tube(center=(0, 0, 0.028), rx=0.089, rz=0.098, start=5, end=175, r=0.0115) | mat("primary_body", color=(0.17, 0.16, 0.15), metallic=0.58, roughness=0.30) | unwrap()
headband_trim = arc_tube(center=(0, 0, 0.032), rx=0.091, rz=0.100, start=18, end=162, r=0.0042) | mat("accent_trim", color=(0.72, 0.61, 0.46), metallic=0.88, roughness=0.22) | unwrap()
cushion_top = arc_tube(center=(0, 0, 0.020), rx=0.080, rz=0.089, start=26, end=154, r=0.0125) | mat("cushion", color=(0.13, 0.12, 0.11), metallic=0.04, roughness=0.84) | unwrap()

# Machined champagne-metal slider collars & gimbal yokes
collar_l = cyl(0.013, 0.016, segs=24, at=(-0.089, 0, 0.032)) | mat("accent_metal", color=(0.74, 0.63, 0.48), metallic=0.90, roughness=0.22) | unwrap()
collar_r = cyl(0.013, 0.016, segs=24, at=(0.089, 0, 0.032)) | mat("accent_metal", color=(0.74, 0.63, 0.48), metallic=0.90, roughness=0.22) | unwrap()
yoke_l = box(0.010, 0.018, 0.058, at=(-0.091, 0, 0.004)) | bevel(vertical, 0.003) | mat("accent_metal", color=(0.74, 0.63, 0.48), metallic=0.90, roughness=0.22) | unwrap()
yoke_r = box(0.010, 0.018, 0.058, at=(0.091, 0, 0.004)) | bevel(vertical, 0.003) | mat("accent_metal", color=(0.74, 0.63, 0.48), metallic=0.90, roughness=0.22) | unwrap()
hinge_l = cyl(0.008, 0.024, segs=24, axis=y, at=(-0.094, 0, -0.022)) | mat("accent_metal", color=(0.74, 0.63, 0.48), metallic=0.90, roughness=0.22) | unwrap()
hinge_r = cyl(0.008, 0.024, segs=24, axis=y, at=(0.094, 0, -0.022)) | mat("accent_metal", color=(0.74, 0.63, 0.48), metallic=0.90, roughness=0.22) | unwrap()

# Sculpted acoustic earcup shells + recessed faceplates
cup_l = cyl(0.048, 0.028, segs=44, axis=x, at=(-0.086, 0, -0.026)) | bevel(outer_rim, 0.007, segs=3) | mat("primary_body", color=(0.17, 0.16, 0.15), metallic=0.58, roughness=0.30) | unwrap()
cup_r = cyl(0.048, 0.028, segs=44, axis=x, at=(0.086, 0, -0.026)) | bevel(outer_rim, 0.007, segs=3) | mat("primary_body", color=(0.17, 0.16, 0.15), metallic=0.58, roughness=0.30) | unwrap()
cap_l = cyl(0.035, 0.006, segs=40, axis=x, at=(-0.100, 0, -0.026)) | bevel(outer_rim, 0.002) | mat("accent_metal", color=(0.68, 0.58, 0.44), metallic=0.84, roughness=0.26) | unwrap()
cap_r = cyl(0.035, 0.006, segs=40, axis=x, at=(0.100, 0, -0.026)) | bevel(outer_rim, 0.002) | mat("accent_metal", color=(0.68, 0.58, 0.44), metallic=0.84, roughness=0.26) | unwrap()

# Brushed champagne acoustic bezel rings
ring_l = torus(0.039, 0.0032, segs=44, rings=16) | rot(0, 90, 0) | move(-0.101, 0, -0.026) | mat("accent_trim", color=(0.78, 0.66, 0.49), metallic=0.92, roughness=0.20) | unwrap()
ring_r = torus(0.039, 0.0032, segs=44, rings=16) | rot(0, 90, 0) | move(0.101, 0, -0.026) | mat("accent_trim", color=(0.78, 0.66, 0.49), metallic=0.92, roughness=0.20) | unwrap()

# Plush contoured memory-foam ear cushions + acoustic driver scrim
pad_l = torus(0.039, 0.0145, segs=44, rings=20) | rot(0, 90, 0) | move(-0.066, 0, -0.026) | mat("cushion", color=(0.11, 0.10, 0.095), metallic=0.03, roughness=0.86) | unwrap()
pad_r = torus(0.039, 0.0145, segs=44, rings=20) | rot(0, 90, 0) | move(0.066, 0, -0.026) | mat("cushion", color=(0.11, 0.10, 0.095), metallic=0.03, roughness=0.86) | unwrap()
scrim_l = cyl(0.033, 0.004, segs=32, axis=x, at=(-0.072, 0, -0.026)) | mat("keys", color=(0.19, 0.17, 0.16), metallic=0.10, roughness=0.90) | unwrap()
scrim_r = cyl(0.033, 0.004, segs=32, axis=x, at=(0.072, 0, -0.026)) | mat("keys", color=(0.19, 0.17, 0.16), metallic=0.10, roughness=0.90) | unwrap()

# Tactile volume dial & ANC control button on right cup
dial_r = cyl(0.0055, 0.006, segs=20, axis=y, at=(0.086, -0.047, -0.036)) | mat("accent_trim", color=(0.76, 0.64, 0.48), metallic=0.90, roughness=0.20) | unwrap()
`
  },
  {
    id: 'smartwatch',
    title: 'Precision Architectural Smartwatch (Illustrative 3D Concept)',
    script: `
units("m")
smooth(50)
pivot("center")

# Architectural upright watch display stand + looped leather/fluoroelastomer strap
# Closed cylindrical strap band lying upright along Y-Z plane (front dial faces -Y)
strap_ring = cyl(0.030, 0.024, segs=44, axis=x, at=(0, 0.008, 0.032)) | mat("strap", color=(0.17, 0.15, 0.14), metallic=0.04, roughness=0.78) | unwrap()
strap_inner = cyl(0.0245, 0.026, segs=40, axis=x, at=(0, 0.008, 0.032)) | mat("keys", color=(0.24, 0.21, 0.18), metallic=0.08, roughness=0.72) | unwrap()
clasp_bot = box(0.027, 0.015, 0.006, at=(0, 0.008, 0.003)) | bevel(all, 0.0015) | mat("accent_metal", color=(0.74, 0.63, 0.48), metallic=0.90, roughness=0.22) | unwrap()

# Sculpted champagne-titanium watch chassis mounted directly onto the front face (-Y) of the band
case_body = box(0.041, 0.013, 0.048, at=(0, -0.022, 0.036)) | bevel(sharp, 0.0045, segs=3) | mat("primary_body", color=(0.74, 0.63, 0.48), metallic=0.88, roughness=0.22) | unwrap()
bezel = box(0.037, 0.003, 0.044, at=(0, -0.0285, 0.036)) | bevel(sharp, 0.003, segs=3) | mat("accent_metal", color=(0.50, 0.40, 0.29), metallic=0.92, roughness=0.18) | unwrap()
screen = box(0.033, 0.0022, 0.040, at=(0, -0.0298, 0.036)) | bevel(sharp, 0.002, segs=2) | mat("screen_glass", color=(0.06, 0.06, 0.07), metallic=0.16, roughness=0.05, emissive=(0.22, 0.18, 0.14), emissive_strength=0.32) | unwrap()

# Illuminated minimal chronograph dial ring on OLED face
dial_ring = torus(0.0115, 0.0009, segs=36, rings=10) | rot(90, 0, 0) | move(0, -0.0312, 0.036) | mat("accent_trim", color=(0.84, 0.72, 0.54), metallic=0.88, roughness=0.20, emissive=(0.60, 0.48, 0.34), emissive_strength=0.60) | unwrap()
hand_min = box(0.0014, 0.0008, 0.009, at=(0, -0.0313, 0.040)) | mat("accent_trim", color=(0.92, 0.85, 0.74), metallic=0.7, roughness=0.2) | unwrap()
hand_hr = box(0.006, 0.0008, 0.0014, at=(0.0028, -0.0313, 0.036)) | mat("accent_trim", color=(0.92, 0.85, 0.74), metallic=0.7, roughness=0.2) | unwrap()

# Knurled rotary crown & tactile side button
crown = cyl(0.0044, 0.0052, segs=24, axis=x, at=(0.0228, -0.022, 0.044)) | mat("accent_trim", color=(0.80, 0.68, 0.50), metallic=0.92, roughness=0.18) | unwrap()
side_btn = box(0.003, 0.005, 0.012, at=(0.0214, -0.022, 0.026)) | bevel(all, 0.0008) | mat("accent_metal", color=(0.68, 0.57, 0.44), metallic=0.90, roughness=0.22) | unwrap()
`
  },
  {
    id: 'laptop',
    title: 'Ultrabook Aluminum Laptop (Illustrative 3D Concept)',
    script: `
units("m")
smooth(45)
pivot("center")

# CNC unibody lower chassis + rubber studio feet
base = box(0.324, 0.224, 0.013, at=(0, 0, 0.008)) | bevel(vertical, 0.011, segs=4) | bevel(top_rim, 0.002) | mat("primary_body", color=(0.76, 0.72, 0.66), metallic=0.86, roughness=0.24) | unwrap()
foot_fl = cyl(0.008, 0.002, segs=16, at=(-0.135, -0.09, 0.001)) | mat("keys", color=(0.12, 0.11, 0.10), metallic=0.05, roughness=0.85) | unwrap()
foot_fr = cyl(0.008, 0.002, segs=16, at=(0.135, -0.09, 0.001)) | mat("keys", color=(0.12, 0.11, 0.10), metallic=0.05, roughness=0.85) | unwrap()
foot_bl = cyl(0.008, 0.002, segs=16, at=(-0.135, 0.09, 0.001)) | mat("keys", color=(0.12, 0.11, 0.10), metallic=0.05, roughness=0.85) | unwrap()
foot_br = cyl(0.008, 0.002, segs=16, at=(0.135, 0.09, 0.001)) | mat("keys", color=(0.12, 0.11, 0.10), metallic=0.05, roughness=0.85) | unwrap()

# Recessed keyboard well + 5 distinct sculpted key rows for tactile realism
kb_well = box(0.272, 0.108, 0.0015, at=(0, 0.022, 0.0145)) | bevel(vertical, 0.004) | mat("keys", color=(0.10, 0.095, 0.09), metallic=0.10, roughness=0.72) | unwrap()
row_1 = box(0.262, 0.014, 0.0026, at=(0, 0.062, 0.0156)) | bevel(all, 0.0008) | mat("keys", color=(0.15, 0.14, 0.13), metallic=0.06, roughness=0.62) | unwrap()
row_2 = box(0.262, 0.015, 0.0026, at=(0, 0.043, 0.0156)) | bevel(all, 0.0008) | mat("keys", color=(0.15, 0.14, 0.13), metallic=0.06, roughness=0.62) | unwrap()
row_3 = box(0.262, 0.015, 0.0026, at=(0, 0.023, 0.0156)) | bevel(all, 0.0008) | mat("keys", color=(0.15, 0.14, 0.13), metallic=0.06, roughness=0.62) | unwrap()
row_4 = box(0.262, 0.015, 0.0026, at=(0, 0.003, 0.0156)) | bevel(all, 0.0008) | mat("keys", color=(0.15, 0.14, 0.13), metallic=0.06, roughness=0.62) | unwrap()
row_5 = box(0.115, 0.015, 0.0026, at=(0, -0.017, 0.0156)) | bevel(all, 0.0008) | mat("keys", color=(0.15, 0.14, 0.13), metallic=0.06, roughness=0.62) | unwrap()

# Precision glass trackpad + flank speaker grilles
trackpad = box(0.118, 0.072, 0.0014, at=(0, -0.069, 0.0148)) | bevel(vertical, 0.005) | mat("accent_metal", color=(0.70, 0.66, 0.60), metallic=0.78, roughness=0.18) | unwrap()
spk_l = box(0.014, 0.095, 0.0008, at=(-0.148, 0.022, 0.0147)) | mat("keys", color=(0.24, 0.22, 0.20), metallic=0.25, roughness=0.65) | unwrap()
spk_r = box(0.014, 0.095, 0.0008, at=(0.148, 0.022, 0.0147)) | mat("keys", color=(0.24, 0.22, 0.20), metallic=0.25, roughness=0.65) | unwrap()

# Sculpted anodized barrel hinge
hinge = cyl(0.0062, 0.235, segs=28, axis=x, at=(0, 0.106, 0.015)) | mat("keys", color=(0.14, 0.13, 0.12), metallic=0.45, roughness=0.40) | unwrap()

# Slim unibody display lid + warm champagne ambient architectural display
lid = box(0.324, 0.0075, 0.218) | bevel(sharp, 0.003, segs=2) | rot(-17, 0, 0) | move(0, 0.141, 0.118) | mat("primary_body", color=(0.76, 0.72, 0.66), metallic=0.86, roughness=0.24) | unwrap()
bezel = box(0.314, 0.0022, 0.208) | rot(-17, 0, 0) | move(0, 0.1375, 0.118) | mat("keys", color=(0.06, 0.06, 0.065), metallic=0.15, roughness=0.14) | unwrap()
display = box(0.300, 0.0020, 0.192) | rot(-17, 0, 0) | move(0, 0.1362, 0.118) | mat("screen_glass", color=(0.12, 0.11, 0.10), metallic=0.12, roughness=0.06, emissive=(0.30, 0.25, 0.19), emissive_strength=0.38) | unwrap()
`
  },
  {
    id: 'speaker',
    title: 'Architectural Acoustic Speaker (Illustrative 3D Concept)',
    script: `
units("m")
smooth(50)
pivot("center")

# Weighted brushed champagne architectural plinth base
foot = cyl(0.064, 0.016, segs=48, at=(0, 0, 0.008)) | bevel(outer_rim, 0.003, segs=2) | mat("accent_metal", color=(0.74, 0.63, 0.48), metallic=0.90, roughness=0.22) | unwrap()

# Main acoustic woven fabric drum
body = cyl(0.068, 0.156, segs=48, at=(0, 0, 0.092)) | bevel(outer_rim, 0.008, segs=3) | mat("primary_body", color=(0.20, 0.18, 0.17), metallic=0.08, roughness=0.86) | unwrap()

# Sculpted circumferential champagne acoustic grille trim rings
trim_1 = torus(0.0682, 0.0018, segs=48, rings=10) | move(0, 0, 0.032) | mat("accent_trim", color=(0.74, 0.63, 0.48), metallic=0.88, roughness=0.22) | unwrap()
trim_2 = torus(0.0682, 0.0018, segs=48, rings=10) | move(0, 0, 0.092) | mat("accent_trim", color=(0.74, 0.63, 0.48), metallic=0.88, roughness=0.22) | unwrap()
trim_3 = torus(0.0682, 0.0018, segs=48, rings=10) | move(0, 0, 0.152) | mat("accent_trim", color=(0.74, 0.63, 0.48), metallic=0.88, roughness=0.22) | unwrap()

# Recessed top matte control deck + warm champagne indicator halo + tactile controls
top_cap = cyl(0.060, 0.006, segs=44, at=(0, 0, 0.171)) | mat("keys", color=(0.11, 0.10, 0.095), metallic=0.22, roughness=0.36) | unwrap()
led_ring = torus(0.056, 0.0022, segs=48, rings=14) | move(0, 0, 0.173) | mat("accent_trim", color=(0.86, 0.74, 0.56), metallic=0.50, roughness=0.22, emissive=(0.76, 0.62, 0.42), emissive_strength=0.65) | unwrap()
btn_center = cyl(0.014, 0.004, segs=28, at=(0, 0, 0.175)) | mat("accent_metal", color=(0.74, 0.63, 0.48), metallic=0.90, roughness=0.22) | unwrap()
btn_plus = cyl(0.0055, 0.003, segs=18, at=(0.032, 0, 0.175)) | mat("accent_metal", color=(0.74, 0.63, 0.48), metallic=0.88, roughness=0.24) | unwrap()
btn_minus = cyl(0.0055, 0.003, segs=18, at=(-0.032, 0, 0.175)) | mat("accent_metal", color=(0.74, 0.63, 0.48), metallic=0.88, roughness=0.24) | unwrap()
`
  },
  {
    id: 'smartphone',
    title: 'Flagship Pro Smartphone (Illustrative 3D Concept)',
    script: `
units("m")
smooth(50)
pivot("center")

# Sculpted brushed-titanium chassis (standing cleanly upright with minimal architectural dock)
frame = box(0.076, 0.0086, 0.158) | bevel(sharp, 0.0034, segs=3) | mat("primary_body", color=(0.68, 0.60, 0.49), metallic=0.88, roughness=0.24) | unwrap()

# Front edge-to-edge ceramic OLED display + subtle sensor cutout
screen = box(0.070, 0.0018, 0.150, at=(0, -0.0044, 0)) | bevel(sharp, 0.0012, segs=2) | mat("screen_glass", color=(0.07, 0.07, 0.08), metallic=0.14, roughness=0.05, emissive=(0.24, 0.20, 0.16), emissive_strength=0.34) | unwrap()
island = box(0.018, 0.0012, 0.0055, at=(0, -0.0053, 0.064)) | bevel(sharp, 0.0015) | mat("keys", color=(0.03, 0.03, 0.035), metallic=0.1, roughness=0.12) | unwrap()

# Precision rear satin-glass camera plateau
cam_island = box(0.035, 0.0038, 0.037, at=(-0.016, 0.0056, 0.050)) | bevel(sharp, 0.002, segs=2) | mat("accent_metal", color=(0.52, 0.44, 0.34), metallic=0.84, roughness=0.22) | unwrap()

# Triple stepped optical camera modules (outer champagne rim + dark sapphire lens element)
rim_1 = cyl(0.0074, 0.0036, segs=32, axis=y, at=(-0.024, 0.0078, 0.059)) | mat("accent_trim", color=(0.78, 0.66, 0.49), metallic=0.92, roughness=0.18) | unwrap()
glass_1 = cyl(0.0052, 0.0040, segs=24, axis=y, at=(-0.024, 0.0080, 0.059)) | mat("screen_glass", color=(0.05, 0.05, 0.07), metallic=0.25, roughness=0.04) | unwrap()
rim_2 = cyl(0.0074, 0.0036, segs=32, axis=y, at=(-0.024, 0.0078, 0.041)) | mat("accent_trim", color=(0.78, 0.66, 0.49), metallic=0.92, roughness=0.18) | unwrap()
glass_2 = cyl(0.0052, 0.0040, segs=24, axis=y, at=(-0.024, 0.0080, 0.041)) | mat("screen_glass", color=(0.05, 0.05, 0.07), metallic=0.25, roughness=0.04) | unwrap()
rim_3 = cyl(0.0074, 0.0036, segs=32, axis=y, at=(-0.008, 0.0078, 0.050)) | mat("accent_trim", color=(0.78, 0.66, 0.49), metallic=0.92, roughness=0.18) | unwrap()
glass_3 = cyl(0.0052, 0.0040, segs=24, axis=y, at=(-0.008, 0.0080, 0.050)) | mat("screen_glass", color=(0.05, 0.05, 0.07), metallic=0.25, roughness=0.04) | unwrap()
flash = cyl(0.0028, 0.0025, segs=18, axis=y, at=(-0.008, 0.0072, 0.062)) | mat("accent_trim", color=(0.94, 0.90, 0.82), metallic=0.2, roughness=0.15) | unwrap()

# Side power, volume & action tactile buttons
btn_pwr = box(0.0024, 0.0032, 0.019, at=(0.039, 0, 0.015)) | mat("accent_metal", color=(0.78, 0.66, 0.49), metallic=0.90, roughness=0.20) | unwrap()
btn_vol_up = box(0.0024, 0.0032, 0.012, at=(-0.039, 0, 0.032)) | mat("accent_metal", color=(0.78, 0.66, 0.49), metallic=0.90, roughness=0.20) | unwrap()
btn_vol_dn = box(0.0024, 0.0032, 0.012, at=(-0.039, 0, 0.015)) | mat("accent_metal", color=(0.78, 0.66, 0.49), metallic=0.90, roughness=0.20) | unwrap()
`
  }
]

const engine = await scultaMod.loadSculta()
const manifest = []

for (const m of MODELS) {
  const session = engine.createSession()
  session.eval(m.script, { strict: true })
  const glbBytes = session.exportSceneBytes('glb')
  const pngBytes = session.exportViewPngBytes({ scene: true, size: 640, view: 'iso', transparent: true, labels: false })
  session.free?.()

  const glbPath = path.join(modelsDir, `${m.id}.glb`)
  const posterPath = path.join(postersDir, `${m.id}.png`)
  fs.writeFileSync(glbPath, Buffer.from(glbBytes))
  fs.writeFileSync(posterPath, Buffer.from(pngBytes))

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
  console.log(`OK ${m.id}.glb -> ${info.sizeKB} KB, ${info.triangles} tris, ${info.meshes} meshes`)
}

fs.writeFileSync(path.join(modelsDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
console.log(`\nRegenerated ${manifest.length} upgraded Champagne Edition GLB models + studio posters.`)
