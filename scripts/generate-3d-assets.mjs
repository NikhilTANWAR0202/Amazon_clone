/**
 * Offline 3D Asset Generator — NOVORA 3D Obsidian Gold Edition
 * Runs at authoring time ONLY (Sculta GPL-3.0-or-later is NEVER bundled in production).
 * Emits high-detail watertight binary glTF 2.0 (.glb) hardware concept models with:
 * - Clean named sub-meshes for runtime hinge animation (laptop lid/bezel/display)
 * - Dedicated OLED screen meshes for dynamic high-resolution studio textures
 * - Brushed champagne-gold chamfer accents for clear silhouette separation on dark obsidian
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

# Satin-graphite architectural headband + brushed champagne-gold spine & plush stitched cushion
headband_outer = arc_tube(center=(0, 0, 0.028), rx=0.089, rz=0.098, start=5, end=175, r=0.0118) | mat("primary_body", color=(0.24, 0.23, 0.22), metallic=0.68, roughness=0.26) | unwrap()
headband_trim = arc_tube(center=(0, 0, 0.032), rx=0.0915, rz=0.1005, start=14, end=166, r=0.0046) | mat("accent_trim", color=(0.79, 0.67, 0.47), metallic=0.92, roughness=0.20) | unwrap()
cushion_top = arc_tube(center=(0, 0, 0.020), rx=0.080, rz=0.089, start=24, end=156, r=0.0128) | mat("cushion", color=(0.15, 0.14, 0.135), metallic=0.06, roughness=0.80) | unwrap()

# Precision machined champagne-gold telescoping collars & dual-axis gimbal yokes
collar_l = cyl(0.0135, 0.017, segs=28, at=(-0.089, 0, 0.032)) | mat("accent_metal", color=(0.78, 0.66, 0.46), metallic=0.92, roughness=0.20) | unwrap()
collar_r = cyl(0.0135, 0.017, segs=28, at=(0.089, 0, 0.032)) | mat("accent_metal", color=(0.78, 0.66, 0.46), metallic=0.92, roughness=0.20) | unwrap()
yoke_l = box(0.011, 0.019, 0.058, at=(-0.091, 0, 0.004)) | bevel(vertical, 0.0032) | mat("accent_metal", color=(0.78, 0.66, 0.46), metallic=0.92, roughness=0.20) | unwrap()
yoke_r = box(0.011, 0.019, 0.058, at=(0.091, 0, 0.004)) | bevel(vertical, 0.0032) | mat("accent_metal", color=(0.78, 0.66, 0.46), metallic=0.92, roughness=0.20) | unwrap()
hinge_l = cyl(0.0085, 0.025, segs=24, axis=y, at=(-0.094, 0, -0.022)) | mat("accent_metal", color=(0.78, 0.66, 0.46), metallic=0.92, roughness=0.20) | unwrap()
hinge_r = cyl(0.0085, 0.025, segs=24, axis=y, at=(0.094, 0, -0.022)) | mat("accent_metal", color=(0.78, 0.66, 0.46), metallic=0.92, roughness=0.20) | unwrap()

# Sculpted acoustic earcup shells + brushed metallic faceplates
cup_l = cyl(0.0485, 0.029, segs=48, axis=x, at=(-0.086, 0, -0.026)) | bevel(outer_rim, 0.0075, segs=3) | mat("primary_body", color=(0.24, 0.23, 0.22), metallic=0.68, roughness=0.26) | unwrap()
cup_r = cyl(0.0485, 0.029, segs=48, axis=x, at=(0.086, 0, -0.026)) | bevel(outer_rim, 0.0075, segs=3) | mat("primary_body", color=(0.24, 0.23, 0.22), metallic=0.68, roughness=0.26) | unwrap()
cap_l = cyl(0.036, 0.0065, segs=44, axis=x, at=(-0.1005, 0, -0.026)) | bevel(outer_rim, 0.0022) | mat("accent_metal", color=(0.56, 0.48, 0.37), metallic=0.86, roughness=0.24) | unwrap()
cap_r = cyl(0.036, 0.0065, segs=44, axis=x, at=(0.1005, 0, -0.026)) | bevel(outer_rim, 0.0022) | mat("accent_metal", color=(0.56, 0.48, 0.37), metallic=0.86, roughness=0.24) | unwrap()

# Gleaming champagne-gold acoustic bezel rings (razor-sharp dark-background edge definition)
ring_l = torus(0.040, 0.0036, segs=48, rings=16) | rot(0, 90, 0) | move(-0.1015, 0, -0.026) | mat("accent_trim", color=(0.82, 0.69, 0.49), metallic=0.94, roughness=0.18) | unwrap()
ring_r = torus(0.040, 0.0036, segs=48, rings=16) | rot(0, 90, 0) | move(0.1015, 0, -0.026) | mat("accent_trim", color=(0.82, 0.69, 0.49), metallic=0.94, roughness=0.18) | unwrap()
inner_rim_l = torus(0.0465, 0.0018, segs=44, rings=12) | rot(0, 90, 0) | move(-0.077, 0, -0.026) | mat("accent_trim", color=(0.74, 0.62, 0.44), metallic=0.90, roughness=0.22) | unwrap()
inner_rim_r = torus(0.0465, 0.0018, segs=44, rings=12) | rot(0, 90, 0) | move(0.077, 0, -0.026) | mat("accent_trim", color=(0.74, 0.62, 0.44), metallic=0.90, roughness=0.22) | unwrap()

# Plush memory-foam ear cushions + woven acoustic driver scrim
pad_l = torus(0.039, 0.0148, segs=48, rings=20) | rot(0, 90, 0) | move(-0.066, 0, -0.026) | mat("cushion", color=(0.14, 0.13, 0.125), metallic=0.04, roughness=0.82) | unwrap()
pad_r = torus(0.039, 0.0148, segs=48, rings=20) | rot(0, 90, 0) | move(0.066, 0, -0.026) | mat("cushion", color=(0.14, 0.13, 0.125), metallic=0.04, roughness=0.82) | unwrap()
scrim_l = cyl(0.033, 0.004, segs=32, axis=x, at=(-0.072, 0, -0.026)) | mat("keys", color=(0.22, 0.20, 0.18), metallic=0.14, roughness=0.86) | unwrap()
scrim_r = cyl(0.033, 0.004, segs=32, axis=x, at=(0.072, 0, -0.026)) | mat("keys", color=(0.22, 0.20, 0.18), metallic=0.14, roughness=0.86) | unwrap()

# Machined champagne volume dial & tactile ANC switch
dial_r = cyl(0.0058, 0.0065, segs=24, axis=y, at=(0.086, -0.047, -0.036)) | mat("accent_trim", color=(0.82, 0.69, 0.49), metallic=0.92, roughness=0.18) | unwrap()
anc_btn = box(0.005, 0.009, 0.004, at=(0.086, -0.047, -0.016)) | bevel(all, 0.001) | mat("accent_trim", color=(0.82, 0.69, 0.49), metallic=0.92, roughness=0.18) | unwrap()
`
  },
  {
    id: 'smartwatch',
    title: 'Precision Architectural Smartwatch (Illustrative 3D Concept)',
    script: `
units("m")
smooth(50)
pivot("center")

# Sculpted matte charcoal strap loop with champagne-gold deployant clasp
strap_ring = cyl(0.030, 0.024, segs=48, axis=x, at=(0, 0.008, 0.032)) | mat("strap", color=(0.20, 0.18, 0.17), metallic=0.08, roughness=0.72) | unwrap()
strap_inner = cyl(0.0245, 0.026, segs=44, axis=x, at=(0, 0.008, 0.032)) | mat("keys", color=(0.28, 0.24, 0.21), metallic=0.12, roughness=0.68) | unwrap()
clasp_bot = box(0.027, 0.016, 0.0065, at=(0, 0.008, 0.0025)) | bevel(all, 0.0016) | mat("accent_metal", color=(0.79, 0.67, 0.47), metallic=0.92, roughness=0.20) | unwrap()

# Brushed champagne-titanium watch chassis + stepped lugs
case_body = box(0.042, 0.0135, 0.049, at=(0, -0.022, 0.036)) | bevel(sharp, 0.0048, segs=3) | mat("primary_body", color=(0.78, 0.66, 0.46), metallic=0.90, roughness=0.20) | unwrap()
bezel = box(0.038, 0.0032, 0.045, at=(0, -0.0288, 0.036)) | bevel(sharp, 0.0032, segs=3) | mat("accent_metal", color=(0.56, 0.46, 0.34), metallic=0.92, roughness=0.18) | unwrap()
screen = box(0.0335, 0.0022, 0.0405, at=(0, -0.0302, 0.036)) | bevel(sharp, 0.002, segs=2) | mat("screen_glass", color=(0.06, 0.06, 0.07), metallic=0.12, roughness=0.05, emissive=(0.35, 0.29, 0.21), emissive_strength=0.45) | unwrap()

# Precision illuminated chronograph dial ring + hands + hour markers
dial_ring = torus(0.0118, 0.0010, segs=40, rings=10) | rot(90, 0, 0) | move(0, -0.0315, 0.036) | mat("accent_trim", color=(0.86, 0.74, 0.54), metallic=0.90, roughness=0.18, emissive=(0.78, 0.64, 0.42), emissive_strength=0.80) | unwrap()
hand_min = box(0.0014, 0.0008, 0.0095, at=(0, -0.0316, 0.040)) | mat("accent_trim", color=(0.95, 0.90, 0.80), metallic=0.7, roughness=0.2, emissive=(0.8, 0.7, 0.5), emissive_strength=0.6) | unwrap()
hand_hr = box(0.0065, 0.0008, 0.0014, at=(0.003, -0.0316, 0.036)) | mat("accent_trim", color=(0.95, 0.90, 0.80), metallic=0.7, roughness=0.2, emissive=(0.8, 0.7, 0.5), emissive_strength=0.6) | unwrap()

# Knurled champagne rotary crown + chamfered side action button
crown = cyl(0.0046, 0.0056, segs=28, axis=x, at=(0.0235, -0.022, 0.044)) | mat("accent_trim", color=(0.84, 0.71, 0.50), metallic=0.94, roughness=0.18) | unwrap()
side_btn = box(0.0032, 0.0052, 0.0125, at=(0.022, -0.022, 0.026)) | bevel(all, 0.0008) | mat("accent_metal", color=(0.72, 0.60, 0.44), metallic=0.90, roughness=0.22) | unwrap()
`
  },
  {
    id: 'laptop',
    title: 'Ultrabook Aluminum Laptop (Illustrative 3D Concept)',
    script: `
units("m")
smooth(45)
pivot("center")

# CNC satin-titanium unibody lower chassis + champagne perimeter chamfer + rubber feet
base = box(0.326, 0.226, 0.0135, at=(0, 0, 0.008)) | bevel(vertical, 0.011, segs=4) | bevel(top_rim, 0.0022) | mat("primary_body", color=(0.66, 0.62, 0.57), metallic=0.88, roughness=0.24) | unwrap()
base_trim = box(0.328, 0.228, 0.0022, at=(0, 0, 0.0138)) | bevel(vertical, 0.011, segs=4) | mat("accent_trim", color=(0.78, 0.66, 0.46), metallic=0.92, roughness=0.20) | unwrap()
foot_fl = cyl(0.008, 0.002, segs=16, at=(-0.135, -0.09, 0.001)) | mat("keys", color=(0.12, 0.11, 0.10), metallic=0.05, roughness=0.85) | unwrap()
foot_fr = cyl(0.008, 0.002, segs=16, at=(0.135, -0.09, 0.001)) | mat("keys", color=(0.12, 0.11, 0.10), metallic=0.05, roughness=0.85) | unwrap()
foot_bl = cyl(0.008, 0.002, segs=16, at=(-0.135, 0.09, 0.001)) | mat("keys", color=(0.12, 0.11, 0.10), metallic=0.05, roughness=0.85) | unwrap()
foot_br = cyl(0.008, 0.002, segs=16, at=(0.135, 0.09, 0.001)) | mat("keys", color=(0.12, 0.11, 0.10), metallic=0.05, roughness=0.85) | unwrap()

# Precision USB-C Thunderbolt side ports
port_l1 = box(0.003, 0.010, 0.0036, at=(-0.1635, 0.055, 0.008)) | mat("keys", color=(0.08, 0.08, 0.08), metallic=0.4, roughness=0.4) | unwrap()
port_l2 = box(0.003, 0.010, 0.0036, at=(-0.1635, 0.036, 0.008)) | mat("keys", color=(0.08, 0.08, 0.08), metallic=0.4, roughness=0.4) | unwrap()
port_r1 = box(0.003, 0.010, 0.0036, at=(0.1635, 0.055, 0.008)) | mat("keys", color=(0.08, 0.08, 0.08), metallic=0.4, roughness=0.4) | unwrap()

# Recessed keyboard well + sculpted multi-zone backlit tactile key blocks
kb_well = box(0.274, 0.110, 0.0018, at=(0, 0.022, 0.0150)) | bevel(vertical, 0.004) | mat("keys", color=(0.09, 0.085, 0.08), metallic=0.14, roughness=0.72) | unwrap()
row_fn = box(0.262, 0.011, 0.0028, at=(0, 0.067, 0.0162)) | bevel(all, 0.0009) | mat("keys", color=(0.18, 0.17, 0.16), metallic=0.10, roughness=0.52) | unwrap()
row_1 = box(0.262, 0.014, 0.0028, at=(0, 0.051, 0.0162)) | bevel(all, 0.0009) | mat("keys", color=(0.19, 0.18, 0.17), metallic=0.10, roughness=0.52) | unwrap()
row_2 = box(0.262, 0.014, 0.0028, at=(0, 0.033, 0.0162)) | bevel(all, 0.0009) | mat("keys", color=(0.19, 0.18, 0.17), metallic=0.10, roughness=0.52) | unwrap()
row_3 = box(0.262, 0.014, 0.0028, at=(0, 0.015, 0.0162)) | bevel(all, 0.0009) | mat("keys", color=(0.19, 0.18, 0.17), metallic=0.10, roughness=0.52) | unwrap()
row_4 = box(0.262, 0.014, 0.0028, at=(0, -0.003, 0.0162)) | bevel(all, 0.0009) | mat("keys", color=(0.19, 0.18, 0.17), metallic=0.10, roughness=0.52) | unwrap()
key_space = box(0.112, 0.014, 0.0028, at=(0, -0.021, 0.0162)) | bevel(all, 0.0009) | mat("keys", color=(0.20, 0.19, 0.18), metallic=0.10, roughness=0.50) | unwrap()
key_mod_l = box(0.064, 0.014, 0.0028, at=(-0.097, -0.021, 0.0162)) | bevel(all, 0.0009) | mat("keys", color=(0.19, 0.18, 0.17), metallic=0.10, roughness=0.52) | unwrap()
key_mod_r = box(0.064, 0.014, 0.0028, at=(0.097, -0.021, 0.0162)) | bevel(all, 0.0009) | mat("keys", color=(0.19, 0.18, 0.17), metallic=0.10, roughness=0.52) | unwrap()

# Precision glass haptic trackpad with champagne chamfer surround + acoustic speaker grilles
trackpad_rim = box(0.122, 0.076, 0.0012, at=(0, -0.069, 0.0150)) | bevel(vertical, 0.005) | mat("accent_trim", color=(0.76, 0.64, 0.45), metallic=0.88, roughness=0.22) | unwrap()
trackpad = box(0.117, 0.071, 0.0016, at=(0, -0.069, 0.0154)) | bevel(vertical, 0.0045) | mat("accent_metal", color=(0.54, 0.50, 0.46), metallic=0.78, roughness=0.16) | unwrap()
spk_l = box(0.014, 0.098, 0.0010, at=(-0.149, 0.022, 0.0151)) | mat("keys", color=(0.26, 0.24, 0.22), metallic=0.30, roughness=0.60) | unwrap()
spk_r = box(0.014, 0.098, 0.0010, at=(0.149, 0.022, 0.0151)) | mat("keys", color=(0.26, 0.24, 0.22), metallic=0.30, roughness=0.60) | unwrap()

# Precision anodized barrel hinge (pivot origin at (0, 0.106, 0.0155) for runtime opening/closing!)
hinge = cyl(0.0068, 0.238, segs=28, axis=x, at=(0, 0.106, 0.0155)) | mat("accent_trim", color=(0.68, 0.57, 0.42), metallic=0.88, roughness=0.24) | unwrap()

# Hinged display lid assembly (named lid/lid_trim/bezel/display/webcam for runtime hinge pivot reparenting!)
lid = box(0.326, 0.0078, 0.218) | bevel(sharp, 0.003, segs=2) | rot(-16, 0, 0) | move(0, 0.139, 0.118) | mat("primary_body", color=(0.66, 0.62, 0.57), metallic=0.88, roughness=0.24) | unwrap()
lid_trim = box(0.328, 0.0022, 0.220) | bevel(sharp, 0.002) | rot(-16, 0, 0) | move(0, 0.141, 0.118) | mat("accent_trim", color=(0.78, 0.66, 0.46), metallic=0.92, roughness=0.20) | unwrap()
bezel = box(0.316, 0.0024, 0.208) | rot(-16, 0, 0) | move(0, 0.1355, 0.118) | mat("keys", color=(0.06, 0.06, 0.065), metallic=0.18, roughness=0.14) | unwrap()
display = box(0.302, 0.0022, 0.194) | rot(-16, 0, 0) | move(0, 0.1342, 0.118) | mat("screen_glass", color=(0.16, 0.14, 0.12), metallic=0.08, roughness=0.05, emissive=(0.56, 0.46, 0.32), emissive_strength=0.65) | unwrap()
webcam = cyl(0.0026, 0.0026, segs=18, axis=y, at=(0, 0.163, 0.215)) | mat("accent_trim", color=(0.78, 0.66, 0.46), metallic=0.88, roughness=0.20) | unwrap()
`
  },
  {
    id: 'speaker',
    title: 'Architectural Acoustic Speaker (Illustrative 3D Concept)',
    script: `
units("m")
smooth(50)
pivot("center")

# Weighted brushed champagne architectural plinth foot
foot = cyl(0.065, 0.017, segs=48, at=(0, 0, 0.0085)) | bevel(outer_rim, 0.0032, segs=2) | mat("accent_metal", color=(0.79, 0.67, 0.47), metallic=0.92, roughness=0.20) | unwrap()

# Warm charcoal woven acoustic fabric drum (harmonized dark architectural neutral)
body = cyl(0.0685, 0.156, segs=48, at=(0, 0, 0.092)) | bevel(outer_rim, 0.0085, segs=3) | mat("primary_body", color=(0.24, 0.22, 0.20), metallic=0.14, roughness=0.76) | unwrap()

# 3 gleaming circumferential champagne acoustic grille bands
trim_1 = torus(0.0688, 0.0022, segs=48, rings=12) | move(0, 0, 0.032) | mat("accent_trim", color=(0.82, 0.69, 0.49), metallic=0.92, roughness=0.20) | unwrap()
trim_2 = torus(0.0688, 0.0022, segs=48, rings=12) | move(0, 0, 0.092) | mat("accent_trim", color=(0.82, 0.69, 0.49), metallic=0.92, roughness=0.20) | unwrap()
trim_3 = torus(0.0688, 0.0022, segs=48, rings=12) | move(0, 0, 0.152) | mat("accent_trim", color=(0.82, 0.69, 0.49), metallic=0.92, roughness=0.20) | unwrap()

# Recessed top matte control deck + warm luminous champagne indicator halo + tactile controls
top_cap = cyl(0.060, 0.006, segs=44, at=(0, 0, 0.171)) | mat("keys", color=(0.14, 0.13, 0.12), metallic=0.24, roughness=0.34) | unwrap()
led_ring = torus(0.056, 0.0026, segs=48, rings=14) | move(0, 0, 0.1735) | mat("accent_trim", color=(0.88, 0.76, 0.56), metallic=0.50, roughness=0.20, emissive=(0.82, 0.68, 0.45), emissive_strength=0.90) | unwrap()
btn_center = cyl(0.0145, 0.0045, segs=28, at=(0, 0, 0.1755)) | mat("accent_metal", color=(0.79, 0.67, 0.47), metallic=0.92, roughness=0.20) | unwrap()
btn_plus = cyl(0.0058, 0.0035, segs=18, at=(0.032, 0, 0.1755)) | mat("accent_metal", color=(0.79, 0.67, 0.47), metallic=0.90, roughness=0.22) | unwrap()
btn_minus = cyl(0.0058, 0.0035, segs=18, at=(-0.032, 0, 0.1755)) | mat("accent_metal", color=(0.79, 0.67, 0.47), metallic=0.90, roughness=0.22) | unwrap()
`
  },
  {
    id: 'smartphone',
    title: 'Flagship Pro Smartphone (Illustrative 3D Concept)',
    script: `
units("m")
smooth(50)
pivot("center")

# Sculpted brushed Champagne-Titanium chassis frame (pops sharply on dark stone!)
frame = box(0.077, 0.0090, 0.160) | bevel(sharp, 0.0036, segs=3) | mat("primary_body", color=(0.76, 0.64, 0.46), metallic=0.92, roughness=0.20) | unwrap()

# Satin charcoal frosted rear glass inlay (material separation between metal rail & rear glass)
rear_glass = box(0.072, 0.0014, 0.154, at=(0, 0.0043, 0)) | bevel(sharp, 0.002, segs=2) | mat("cushion", color=(0.21, 0.19, 0.18), metallic=0.22, roughness=0.38) | unwrap()

# Front edge-to-edge ceramic OLED display (receives high-res studio display texture!) + dynamic island
screen = box(0.0715, 0.0018, 0.153, at=(0, -0.0046, 0)) | bevel(sharp, 0.0014, segs=2) | mat("screen_glass", color=(0.12, 0.11, 0.10), metallic=0.10, roughness=0.05, emissive=(0.56, 0.46, 0.32), emissive_strength=0.65) | unwrap()
island = box(0.0185, 0.0012, 0.0056, at=(0, -0.0056, 0.065)) | bevel(sharp, 0.0016) | mat("keys", color=(0.03, 0.03, 0.035), metallic=0.1, roughness=0.10) | unwrap()

# Precision rear satin-glass camera plateau + LiDAR + flash
cam_island = box(0.036, 0.0042, 0.038, at=(-0.016, 0.0062, 0.050)) | bevel(sharp, 0.0022, segs=2) | mat("accent_metal", color=(0.56, 0.47, 0.35), metallic=0.86, roughness=0.20) | unwrap()

# Triple stepped optical camera modules (outer gleaming champagne rim + sapphire optical glass)
rim_1 = cyl(0.0076, 0.0038, segs=32, axis=y, at=(-0.024, 0.0085, 0.059)) | mat("accent_trim", color=(0.84, 0.72, 0.52), metallic=0.94, roughness=0.16) | unwrap()
glass_1 = cyl(0.0054, 0.0042, segs=24, axis=y, at=(-0.024, 0.0088, 0.059)) | mat("keys", color=(0.05, 0.05, 0.06), metallic=0.35, roughness=0.04) | unwrap()
rim_2 = cyl(0.0076, 0.0038, segs=32, axis=y, at=(-0.024, 0.0085, 0.041)) | mat("accent_trim", color=(0.84, 0.72, 0.52), metallic=0.94, roughness=0.16) | unwrap()
glass_2 = cyl(0.0054, 0.0042, segs=24, axis=y, at=(-0.024, 0.0088, 0.041)) | mat("keys", color=(0.05, 0.05, 0.06), metallic=0.35, roughness=0.04) | unwrap()
rim_3 = cyl(0.0076, 0.0038, segs=32, axis=y, at=(-0.008, 0.0085, 0.050)) | mat("accent_trim", color=(0.84, 0.72, 0.52), metallic=0.94, roughness=0.16) | unwrap()
glass_3 = cyl(0.0054, 0.0042, segs=24, axis=y, at=(-0.008, 0.0088, 0.050)) | mat("keys", color=(0.05, 0.05, 0.06), metallic=0.35, roughness=0.04) | unwrap()
flash = cyl(0.0030, 0.0026, segs=18, axis=y, at=(-0.008, 0.0078, 0.062)) | mat("accent_trim", color=(0.95, 0.90, 0.80), metallic=0.2, roughness=0.15, emissive=(0.85, 0.78, 0.65), emissive_strength=0.45) | unwrap()
lidar = cyl(0.0028, 0.0026, segs=18, axis=y, at=(-0.008, 0.0078, 0.039)) | mat("keys", color=(0.06, 0.06, 0.07), metallic=0.3, roughness=0.10) | unwrap()

# Side power, volume & action tactile buttons
btn_pwr = box(0.0026, 0.0034, 0.020, at=(0.0395, 0, 0.015)) | mat("accent_metal", color=(0.84, 0.72, 0.52), metallic=0.92, roughness=0.18) | unwrap()
btn_vol_up = box(0.0026, 0.0034, 0.012, at=(-0.0395, 0, 0.032)) | mat("accent_metal", color=(0.84, 0.72, 0.52), metallic=0.92, roughness=0.18) | unwrap()
btn_vol_dn = box(0.0026, 0.0034, 0.012, at=(-0.0395, 0, 0.015)) | mat("accent_metal", color=(0.84, 0.72, 0.52), metallic=0.92, roughness=0.18) | unwrap()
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
console.log(`\nRegenerated ${manifest.length} upgraded Obsidian Gold GLB models + studio posters.`)
