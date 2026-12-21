/**
 * Offline Blueprint-Driven 3D Asset Generator — NOVORA Curved 3D Product Archive
 * Authoring-time ONLY (Sculta GPL-3.0-or-later is NEVER bundled in production).
 *
 * Follows Khronos 3D Commerce Real-Time Asset Creation Guidelines:
 *  - Real-world 1:1 meter scale (units("m"))
 *  - Metallic-Roughness glTF 2.0 PBR materials (no synthetic gold tinting over real products)
 *  - Clean named sub-meshes (including laptop lid/bezel/display/notch for runtime hinge motion)
 *  - Verified manufacturer dimensions:
 *      1. Sony WH-1000XM6: 254 g verified; foldable hinge knuckles, oval cups (~96x78mm est.), 3.5mm + USB-C + tactile buttons
 *      2. Apple iPhone 16 Pro: 149.6 x 71.5 x 8.25 mm verified; Grade 5 Titanium, flush sapphire Camera Control, Action button, USB-C, triple-lens plateau + LiDAR
 *      3. Apple MacBook Air 13-inch (M4): 304.1 x 215.0 x 11.3 mm verified; flat CNC aluminum, MagSafe 3 + 2x TB4 + 3.5mm, Touch ID, 12MP notch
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
    productId: '6b28200b19f46361d0db3b18',
    title: 'Sony WH-1000XM6 Wireless Headphones (Blueprint-Rebuilt 3D Model)',
    verifiedDimsMm: { weightGrams: 254, driverMm: 30 },
    estimatedDimsMm: { width: 176, depth: 82, height: 202 },
    script: `
units("m")
smooth(55)
pivot("center")

# 1. Wider asymmetric padded headband arch (~176 mm outer span, ~34 mm crown width)
headband_core = arc_tube(center=(0, 0, 0.036), rx=0.082, rz=0.092, start=10, end=170, r=0.0115) | scale(1.0, 1.48, 1.0) | mat("primary_body", color=(0.135, 0.138, 0.145), metallic=0.08, roughness=0.48) | unwrap()
headband_pad = arc_tube(center=(0, 0, 0.031), rx=0.075, rz=0.084, start=20, end=160, r=0.0108) | scale(1.0, 1.38, 1.0) | mat("cushion", color=(0.105, 0.108, 0.114), metallic=0.04, roughness=0.76) | unwrap()

# 2. Stepless telescoping metal slider sleeves & signature WH-1000XM6 inward-folding hinge knuckles
slider_l = cyl(0.0082, 0.022, segs=28, at=(-0.082, 0, 0.039)) | scale(1.0, 1.45, 1.0) | mat("accent_metal", color=(0.52, 0.53, 0.56), metallic=0.88, roughness=0.24) | unwrap()
slider_r = cyl(0.0082, 0.022, segs=28, at=(0.082, 0, 0.039)) | scale(1.0, 1.45, 1.0) | mat("accent_metal", color=(0.52, 0.53, 0.56), metallic=0.88, roughness=0.24) | unwrap()

# Inward-folding barrel knuckle & pivot pin (distinguishes XM6 from non-folding XM5)
fold_knuckle_l = cyl(0.0088, 0.021, segs=28, axis=y, at=(-0.084, 0, 0.022)) | mat("accent_metal", color=(0.60, 0.61, 0.64), metallic=0.90, roughness=0.22) | unwrap()
fold_knuckle_r = cyl(0.0088, 0.021, segs=28, axis=y, at=(0.084, 0, 0.022)) | mat("accent_metal", color=(0.60, 0.61, 0.64), metallic=0.90, roughness=0.22) | unwrap()

# Sculpted tapered swivel-flat fork yokes
yoke_l = box(0.0095, 0.014, 0.044, at=(-0.086, 0, -0.002)) | bevel(sharp, 0.0032, segs=2) | mat("primary_body", color=(0.145, 0.148, 0.155), metallic=0.14, roughness=0.44) | unwrap()
yoke_r = box(0.0095, 0.014, 0.044, at=(0.086, 0, -0.002)) | bevel(sharp, 0.0032, segs=2) | mat("primary_body", color=(0.145, 0.148, 0.155), metallic=0.14, roughness=0.44) | unwrap()
swivel_collar_l = cyl(0.0068, 0.012, segs=24, at=(-0.084, 0, -0.022)) | mat("accent_metal", color=(0.54, 0.55, 0.58), metallic=0.88, roughness=0.24) | unwrap()
swivel_collar_r = cyl(0.0068, 0.012, segs=24, at=(0.084, 0, -0.022)) | mat("accent_metal", color=(0.54, 0.55, 0.58), metallic=0.88, roughness=0.24) | unwrap()

# 3. True Oval Contoured Acoustic Earcup Shells (~96 mm H x 78 mm W -> 0.048 radius * scale(1, 0.81, 1.0))
cup_l = cyl(0.0475, 0.025, segs=56, axis=x) | bevel(outer_rim, 0.0095, segs=4) | scale(1.0, 0.81, 1.0) | move(-0.075, 0, -0.042) | mat("primary_body", color=(0.135, 0.138, 0.145), metallic=0.06, roughness=0.50) | unwrap()
cup_r = cyl(0.0475, 0.025, segs=56, axis=x) | bevel(outer_rim, 0.0095, segs=4) | scale(1.0, 0.81, 1.0) | move(0.075, 0, -0.042) | mat("primary_body", color=(0.135, 0.138, 0.145), metallic=0.06, roughness=0.50) | unwrap()

# Smooth recessed outer acoustic faceplates (right cup = capacitive touch surface)
face_l = cyl(0.0385, 0.004, segs=48, axis=x) | bevel(outer_rim, 0.0018, segs=2) | scale(1.0, 0.80, 1.0) | move(-0.0875, 0, -0.042) | mat("primary_body", color=(0.12, 0.123, 0.13), metallic=0.06, roughness=0.54) | unwrap()
face_r = cyl(0.0385, 0.004, segs=48, axis=x) | bevel(outer_rim, 0.0018, segs=2) | scale(1.0, 0.80, 1.0) | move(0.0875, 0, -0.042) | mat("primary_body", color=(0.12, 0.123, 0.13), metallic=0.06, roughness=0.54) | unwrap()

# Fine machined matte-chrome perimeter reveal seam & external 12-mic beamforming mesh ports
mic_top_l = box(0.0045, 0.011, 0.0038, at=(-0.083, 0, -0.004)) | bevel(all, 0.001) | mat("accent_metal", color=(0.44, 0.45, 0.48), metallic=0.72, roughness=0.32) | unwrap()
mic_top_r = box(0.0045, 0.011, 0.0038, at=(0.083, 0, -0.004)) | bevel(all, 0.001) | mat("accent_metal", color=(0.44, 0.45, 0.48), metallic=0.72, roughness=0.32) | unwrap()
mic_fwd_l = box(0.0042, 0.0038, 0.011, at=(-0.083, -0.032, -0.042)) | bevel(all, 0.001) | mat("accent_metal", color=(0.44, 0.45, 0.48), metallic=0.72, roughness=0.32) | unwrap()
mic_fwd_r = box(0.0042, 0.0038, 0.011, at=(0.083, -0.032, -0.042)) | bevel(all, 0.001) | mat("accent_metal", color=(0.44, 0.45, 0.48), metallic=0.72, roughness=0.32) | unwrap()
mic_aft_l = box(0.0042, 0.0038, 0.011, at=(-0.083, 0.032, -0.042)) | bevel(all, 0.001) | mat("accent_metal", color=(0.44, 0.45, 0.48), metallic=0.72, roughness=0.32) | unwrap()
mic_aft_r = box(0.0042, 0.0038, 0.011, at=(0.083, 0.032, -0.042)) | bevel(all, 0.001) | mat("accent_metal", color=(0.44, 0.45, 0.48), metallic=0.72, roughness=0.32) | unwrap()

# 4. Plush Deep Oval Memory-Foam Ear Cushions (~21 mm thick) + interior woven 30mm acoustic scrim
pad_l = torus(0.0385, 0.0135, segs=56, rings=24) | rot(0, 90, 0) | scale(1.0, 0.80, 1.0) | move(-0.056, 0, -0.042) | mat("cushion", color=(0.10, 0.102, 0.108), metallic=0.03, roughness=0.80) | unwrap()
pad_r = torus(0.0385, 0.0135, segs=56, rings=24) | rot(0, 90, 0) | scale(1.0, 0.80, 1.0) | move(0.056, 0, -0.042) | mat("cushion", color=(0.10, 0.102, 0.108), metallic=0.03, roughness=0.80) | unwrap()
scrim_l = cyl(0.033, 0.0035, segs=36, axis=x) | scale(1.0, 0.78, 1.0) | move(-0.062, 0, -0.042) | mat("keys", color=(0.18, 0.185, 0.195), metallic=0.08, roughness=0.86) | unwrap()
scrim_r = cyl(0.033, 0.0035, segs=36, axis=x) | scale(1.0, 0.78, 1.0) | move(0.062, 0, -0.042) | mat("keys", color=(0.18, 0.185, 0.195), metallic=0.08, roughness=0.86) | unwrap()

# 5. Authentic WH-1000XM6 Controls & Ports
# Left earcup: circular Power/BT button, elongated NC/AMB button, bottom 3.5mm analog stereo jack
btn_pwr = cyl(0.0038, 0.0035, segs=22, axis=y, at=(-0.075, 0.036, -0.062)) | mat("accent_metal", color=(0.42, 0.44, 0.48), metallic=0.65, roughness=0.35) | unwrap()
btn_nc = box(0.0042, 0.0036, 0.011, at=(-0.075, 0.031, -0.075)) | bevel(all, 0.0012) | mat("accent_metal", color=(0.42, 0.44, 0.48), metallic=0.65, roughness=0.35) | unwrap()
jack_35_ring = cyl(0.0034, 0.0028, segs=24, at=(-0.075, 0.012, -0.089)) | mat("accent_metal", color=(0.76, 0.77, 0.79), metallic=0.92, roughness=0.18) | unwrap()
jack_35_hole = cyl(0.0018, 0.0034, segs=18, at=(-0.075, 0.012, -0.0895)) | mat("keys", color=(0.03, 0.03, 0.035), metallic=0.2, roughness=0.5) | unwrap()

# Right earcup: bottom USB-C PD charging port + micro status LED
usbc_rim = box(0.0046, 0.0094, 0.0026, at=(0.075, 0.008, -0.089)) | bevel(all, 0.001) | mat("accent_metal", color=(0.68, 0.69, 0.72), metallic=0.88, roughness=0.22) | unwrap()
usbc_slot = box(0.0028, 0.0074, 0.0032, at=(0.075, 0.008, -0.0894)) | mat("keys", color=(0.03, 0.03, 0.035), metallic=0.2, roughness=0.5) | unwrap()
`
  },
  {
    id: 'smartphone',
    productId: '6b28200b19f46361d0db3b12',
    title: 'Apple iPhone 16 Pro (Blueprint-Rebuilt 3D Model)',
    verifiedDimsMm: { width: 71.5, depth: 8.25, height: 149.6, weightGrams: 199 },
    estimatedDimsMm: { cameraPlateau: [35.5, 36.8], depthWithLens: 12.6 },
    script: `
units("m")
smooth(55)
pivot("center")

# 1. Exact Verified Apple Grade 5 Titanium Chassis: 71.5 mm (W) x 8.25 mm (D) x 149.6 mm (H)
frame = box(0.0715, 0.00825, 0.1496) | bevel(sharp, 0.0036, segs=4) | mat("primary_body", color=(0.72, 0.70, 0.67), metallic=0.90, roughness=0.24) | unwrap()

# 2. Color-infused textured matte rear glass inlay (distinct finish separation from brushed Titanium rails)
rear_glass = box(0.0672, 0.0011, 0.1452, at=(0, 0.0040, 0)) | bevel(sharp, 0.0022, segs=2) | mat("cushion", color=(0.65, 0.63, 0.60), metallic=0.08, roughness=0.44) | unwrap()

# 3. Ultra-thin OLED black border + 6.3-inch Ceramic Shield display glass + Dynamic Island
screen_bezel = box(0.0686, 0.0012, 0.1466, at=(0, -0.0040, 0)) | bevel(sharp, 0.0018, segs=2) | mat("keys", color=(0.04, 0.04, 0.045), metallic=0.14, roughness=0.12) | unwrap()
screen = box(0.0662, 0.0014, 0.1438, at=(0, -0.0042, 0)) | bevel(sharp, 0.0014, segs=2) | mat("screen_glass", color=(0.08, 0.10, 0.16), metallic=0.06, roughness=0.05) | unwrap()
island = box(0.0182, 0.0011, 0.0054, at=(0, -0.00485, 0.0628)) | bevel(sharp, 0.0018, segs=2) | mat("keys", color=(0.02, 0.02, 0.025), metallic=0.10, roughness=0.08) | unwrap()
ear_slit = box(0.014, 0.0008, 0.0012, at=(0, -0.0047, 0.0728)) | mat("keys", color=(0.02, 0.02, 0.025), metallic=0.1, roughness=0.4) | unwrap()

# 4. Rear Pro Triple-Camera Plateau (~35.5 x 36.8 mm frosted glass island)
cam_island = box(0.0355, 0.0024, 0.0368, at=(-0.0142, 0.0052, 0.0482)) | bevel(sharp, 0.0022, segs=3) | mat("accent_metal", color=(0.69, 0.67, 0.64), metallic=0.22, roughness=0.34) | unwrap()

# 3 Pro Stepped Optical Lenses (48MP Fusion, 48MP Ultra Wide, 12MP 5x Telephoto)
rim_1 = cyl(0.0074, 0.0036, segs=36, axis=y, at=(-0.0228, 0.0072, 0.0572)) | mat("accent_trim", color=(0.76, 0.74, 0.71), metallic=0.92, roughness=0.18) | unwrap()
barrel_1 = cyl(0.0061, 0.0039, segs=30, axis=y, at=(-0.0228, 0.0073, 0.0572)) | mat("keys", color=(0.05, 0.05, 0.06), metallic=0.32, roughness=0.10) | unwrap()
glass_1 = cyl(0.0038, 0.0042, segs=24, axis=y, at=(-0.0228, 0.0074, 0.0572)) | mat("screen_glass", color=(0.07, 0.11, 0.22), metallic=0.18, roughness=0.03) | unwrap()

rim_2 = cyl(0.0074, 0.0036, segs=36, axis=y, at=(-0.0228, 0.0072, 0.0394)) | mat("accent_trim", color=(0.76, 0.74, 0.71), metallic=0.92, roughness=0.18) | unwrap()
barrel_2 = cyl(0.0061, 0.0039, segs=30, axis=y, at=(-0.0228, 0.0073, 0.0394)) | mat("keys", color=(0.05, 0.05, 0.06), metallic=0.32, roughness=0.10) | unwrap()
glass_2 = cyl(0.0038, 0.0042, segs=24, axis=y, at=(-0.0228, 0.0074, 0.0394)) | mat("screen_glass", color=(0.07, 0.11, 0.22), metallic=0.18, roughness=0.03) | unwrap()

rim_3 = cyl(0.0074, 0.0036, segs=36, axis=y, at=(-0.0056, 0.0072, 0.0483)) | mat("accent_trim", color=(0.76, 0.74, 0.71), metallic=0.92, roughness=0.18) | unwrap()
barrel_3 = cyl(0.0061, 0.0039, segs=30, axis=y, at=(-0.0056, 0.0073, 0.0483)) | mat("keys", color=(0.05, 0.05, 0.06), metallic=0.32, roughness=0.10) | unwrap()
glass_3 = cyl(0.0038, 0.0042, segs=24, axis=y, at=(-0.0056, 0.0074, 0.0483)) | mat("screen_glass", color=(0.07, 0.11, 0.22), metallic=0.18, roughness=0.03) | unwrap()

# Adaptive True Tone Flash + LiDAR Scanner + rear mic pinhole
flash = cyl(0.0029, 0.0022, segs=22, axis=y, at=(-0.0056, 0.0064, 0.0602)) | mat("accent_trim", color=(0.94, 0.91, 0.85), metallic=0.10, roughness=0.16) | unwrap()
lidar = cyl(0.0029, 0.0022, segs=22, axis=y, at=(-0.0056, 0.0064, 0.0364)) | mat("keys", color=(0.04, 0.04, 0.05), metallic=0.24, roughness=0.08) | unwrap()

# 5. Authentic iPhone 16 Pro Side Rails & Bottom Port
# Right rail: Side Power button + NEW Flush Sapphire Camera Control button
btn_pwr = box(0.0018, 0.0026, 0.0185, at=(0.0362, 0, 0.019)) | bevel(all, 0.0006) | mat("primary_body", color=(0.74, 0.72, 0.69), metallic=0.92, roughness=0.20) | unwrap()
btn_cam_ctrl = box(0.0012, 0.0028, 0.0138, at=(0.0359, 0, -0.029)) | bevel(all, 0.0005) | mat("keys", color=(0.14, 0.15, 0.17), metallic=0.42, roughness=0.08) | unwrap()

# Left rail: Action Button + Volume Up + Volume Down
btn_action = box(0.0018, 0.0026, 0.0078, at=(-0.0362, 0, 0.0415)) | bevel(all, 0.0006) | mat("primary_body", color=(0.74, 0.72, 0.69), metallic=0.92, roughness=0.20) | unwrap()
btn_vol_up = box(0.0018, 0.0026, 0.0128, at=(-0.0362, 0, 0.0255)) | bevel(all, 0.0006) | mat("primary_body", color=(0.74, 0.72, 0.69), metallic=0.92, roughness=0.20) | unwrap()
btn_vol_dn = box(0.0018, 0.0026, 0.0128, at=(-0.0362, 0, 0.0095)) | bevel(all, 0.0006) | mat("primary_body", color=(0.74, 0.72, 0.69), metallic=0.92, roughness=0.20) | unwrap()

# Bottom rail: Centered USB-C connector + acoustic speaker/mic perforations
usbc_port = box(0.0088, 0.0030, 0.0018, at=(0, 0, -0.0748)) | bevel(all, 0.0008) | mat("keys", color=(0.05, 0.05, 0.06), metallic=0.5, roughness=0.35) | unwrap()
spk_l1 = cyl(0.00075, 0.0014, segs=12, at=(-0.016, 0, -0.0748)) | mat("keys", color=(0.06, 0.06, 0.07), metallic=0.3, roughness=0.4) | unwrap()
spk_l2 = cyl(0.00075, 0.0014, segs=12, at=(-0.019, 0, -0.0748)) | mat("keys", color=(0.06, 0.06, 0.07), metallic=0.3, roughness=0.4) | unwrap()
spk_l3 = cyl(0.00075, 0.0014, segs=12, at=(-0.022, 0, -0.0748)) | mat("keys", color=(0.06, 0.06, 0.07), metallic=0.3, roughness=0.4) | unwrap()
spk_r1 = cyl(0.00075, 0.0014, segs=12, at=(0.015, 0, -0.0748)) | mat("keys", color=(0.06, 0.06, 0.07), metallic=0.3, roughness=0.4) | unwrap()
spk_r2 = cyl(0.00075, 0.0014, segs=12, at=(0.018, 0, -0.0748)) | mat("keys", color=(0.06, 0.06, 0.07), metallic=0.3, roughness=0.4) | unwrap()
spk_r3 = cyl(0.00075, 0.0014, segs=12, at=(0.021, 0, -0.0748)) | mat("keys", color=(0.06, 0.06, 0.07), metallic=0.3, roughness=0.4) | unwrap()
spk_r4 = cyl(0.00075, 0.0014, segs=12, at=(0.024, 0, -0.0748)) | mat("keys", color=(0.06, 0.06, 0.07), metallic=0.3, roughness=0.4) | unwrap()
`
  },
  {
    id: 'laptop',
    productId: '6b28200b19f46361d0db3b15',
    title: 'Apple MacBook Air 13-inch M4 (Blueprint-Rebuilt 3D Model)',
    verifiedDimsMm: { width: 304.1, depth: 215.0, closedHeight: 11.3, weightKg: 1.24 },
    estimatedDimsMm: { baseThickness: 7.5, lidThickness: 3.8, trackpad: [124, 80] },
    script: `
units("m")
smooth(50)
pivot("center")

# 1. Exact Verified Apple MacBook Air 13-inch M4 Lower Chassis: 304.1 x 215.0 x ~7.5 mm base slab
base = box(0.3041, 0.2150, 0.0075, at=(0, 0, 0.0049)) | bevel(vertical, 0.0115, segs=4) | bevel(top_rim, 0.0014) | mat("primary_body", color=(0.79, 0.83, 0.88), metallic=0.88, roughness=0.24) | unwrap()

# 4 recessed low-profile circular feet + front thumb opening scoop indent
foot_fl = cyl(0.0095, 0.0014, segs=20, at=(-0.122, -0.084, 0.0007)) | mat("keys", color=(0.14, 0.14, 0.15), metallic=0.06, roughness=0.84) | unwrap()
foot_fr = cyl(0.0095, 0.0014, segs=20, at=(0.122, -0.084, 0.0007)) | mat("keys", color=(0.14, 0.14, 0.15), metallic=0.06, roughness=0.84) | unwrap()
foot_bl = cyl(0.0095, 0.0014, segs=20, at=(-0.122, 0.084, 0.0007)) | mat("keys", color=(0.14, 0.14, 0.15), metallic=0.06, roughness=0.84) | unwrap()
foot_br = cyl(0.0095, 0.0014, segs=20, at=(0.122, 0.084, 0.0007)) | mat("keys", color=(0.14, 0.14, 0.15), metallic=0.06, roughness=0.84) | unwrap()
thumb_scoop = box(0.044, 0.0022, 0.0028, at=(0, -0.1072, 0.0076)) | bevel(all, 0.0008) | mat("accent_metal", color=(0.66, 0.70, 0.75), metallic=0.86, roughness=0.28) | unwrap()

# 2. Authentic Verified Ports: Left MagSafe 3 + 2x Thunderbolt 4 (USB-C), Right 3.5 mm headphone jack (fanless)
port_magsafe = box(0.0022, 0.0155, 0.0038, at=(-0.1522, 0.072, 0.0049)) | bevel(all, 0.0008) | mat("keys", color=(0.10, 0.11, 0.12), metallic=0.55, roughness=0.32) | unwrap()
port_tb1 = box(0.0022, 0.0092, 0.0031, at=(-0.1522, 0.052, 0.0049)) | bevel(all, 0.0008) | mat("keys", color=(0.06, 0.06, 0.07), metallic=0.50, roughness=0.35) | unwrap()
port_tb2 = box(0.0022, 0.0092, 0.0031, at=(-0.1522, 0.036, 0.0049)) | bevel(all, 0.0008) | mat("keys", color=(0.06, 0.06, 0.07), metallic=0.50, roughness=0.35) | unwrap()
port_jack = cyl(0.0022, 0.0024, segs=18, axis=x, at=(0.1522, 0.064, 0.0049)) | mat("keys", color=(0.06, 0.06, 0.07), metallic=0.50, roughness=0.35) | unwrap()

# 3. Black Anodized Recessed Magic Keyboard Well + Full-Height Function Row + Touch ID + Force Touch Trackpad
kb_well = box(0.274, 0.106, 0.0012, at=(0, 0.024, 0.0086)) | bevel(vertical, 0.004) | mat("keys", color=(0.07, 0.072, 0.078), metallic=0.14, roughness=0.68) | unwrap()

# Full-height Function Row (left keys + distinct Touch ID sensor key top-right)
row_fn = box(0.242, 0.0128, 0.0018, at=(-0.010, 0.066, 0.0094)) | bevel(all, 0.0006) | mat("keys", color=(0.13, 0.135, 0.142), metallic=0.08, roughness=0.54) | unwrap()
key_touchid = box(0.0145, 0.0128, 0.0018, at=(0.123, 0.066, 0.0094)) | bevel(all, 0.0006) | mat("keys", color=(0.11, 0.115, 0.122), metallic=0.10, roughness=0.46) | unwrap()
touchid_ring = torus(0.0042, 0.0005, segs=24, rings=8) | move(0.123, 0.066, 0.0104) | mat("accent_metal", color=(0.45, 0.46, 0.50), metallic=0.82, roughness=0.22) | unwrap()

# Sculpted QWERTY key rows + Spacebar + Inverted-T arrows
row_num = box(0.262, 0.0138, 0.0018, at=(0, 0.049, 0.0094)) | bevel(all, 0.0006) | mat("keys", color=(0.13, 0.135, 0.142), metallic=0.08, roughness=0.54) | unwrap()
row_q = box(0.262, 0.0138, 0.0018, at=(0, 0.032, 0.0094)) | bevel(all, 0.0006) | mat("keys", color=(0.13, 0.135, 0.142), metallic=0.08, roughness=0.54) | unwrap()
row_a = box(0.262, 0.0138, 0.0018, at=(0, 0.015, 0.0094)) | bevel(all, 0.0006) | mat("keys", color=(0.13, 0.135, 0.142), metallic=0.08, roughness=0.54) | unwrap()
row_z = box(0.262, 0.0138, 0.0018, at=(0, -0.002, 0.0094)) | bevel(all, 0.0006) | mat("keys", color=(0.13, 0.135, 0.142), metallic=0.08, roughness=0.54) | unwrap()
key_space = box(0.098, 0.0138, 0.0018, at=(-0.006, -0.019, 0.0094)) | bevel(all, 0.0006) | mat("keys", color=(0.135, 0.14, 0.148), metallic=0.08, roughness=0.52) | unwrap()
key_mod_l = box(0.070, 0.0138, 0.0018, at=(-0.096, -0.019, 0.0094)) | bevel(all, 0.0006) | mat("keys", color=(0.13, 0.135, 0.142), metallic=0.08, roughness=0.54) | unwrap()
key_mod_r = box(0.032, 0.0138, 0.0018, at=(0.064, -0.019, 0.0094)) | bevel(all, 0.0006) | mat("keys", color=(0.13, 0.135, 0.142), metallic=0.08, roughness=0.54) | unwrap()
key_arrows = box(0.044, 0.0128, 0.0018, at=(0.109, -0.019, 0.0094)) | bevel(all, 0.0006) | mat("keys", color=(0.13, 0.135, 0.142), metallic=0.08, roughness=0.54) | unwrap()

# Centered Satin Glass Force Touch Trackpad (~124 x 80 mm)
trackpad_seam = box(0.1255, 0.0795, 0.0008, at=(0, -0.067, 0.0085)) | bevel(vertical, 0.0045) | mat("keys", color=(0.48, 0.51, 0.55), metallic=0.4, roughness=0.4) | unwrap()
trackpad = box(0.1235, 0.0775, 0.0011, at=(0, -0.067, 0.0087)) | bevel(vertical, 0.0042) | mat("accent_metal", color=(0.76, 0.80, 0.85), metallic=0.68, roughness=0.18) | unwrap()

# 4. Black Polymer Recessed Clutch Hinge (pivot origin at y=0.099, z=0.0092 for live lid open/close!)
hinge = cyl(0.0046, 0.228, segs=24, axis=x, at=(0, 0.099, 0.0092)) | mat("keys", color=(0.07, 0.072, 0.078), metallic=0.16, roughness=0.45) | unwrap()

# 5. Ultra-Thin 13.6-Inch Liquid Retina Display Lid (~3.8 mm thick) with centered 12MP Camera Notch
# Sub-mesh names (lid / bezel / display / notch / webcam) preserved for runtime hinge reparenting!
lid = box(0.3041, 0.0038, 0.210) | bevel(sharp, 0.0016, segs=2) | rot(-14, 0, 0) | move(0, 0.127, 0.111) | mat("primary_body", color=(0.79, 0.83, 0.88), metallic=0.88, roughness=0.24) | unwrap()
bezel = box(0.298, 0.0016, 0.204) | rot(-14, 0, 0) | move(0, 0.1246, 0.111) | mat("keys", color=(0.04, 0.04, 0.045), metallic=0.16, roughness=0.14) | unwrap()
display = box(0.288, 0.0014, 0.190) | rot(-14, 0, 0) | move(0, 0.1238, 0.112) | mat("screen_glass", color=(0.09, 0.13, 0.24), metallic=0.06, roughness=0.05) | unwrap()
notch = box(0.036, 0.0018, 0.0085) | bevel(all, 0.0006) | rot(-14, 0, 0) | move(0, 0.1462, 0.201) | mat("keys", color=(0.03, 0.03, 0.035), metallic=0.12, roughness=0.12) | unwrap()
webcam = cyl(0.0018, 0.0020, segs=16, axis=y, at=(0, 0.1456, 0.201)) | mat("screen_glass", color=(0.08, 0.14, 0.28), metallic=0.25, roughness=0.04) | unwrap()
`
  },
  {
    id: 'smartwatch',
    productId: '6b28200b19f46361d0db3b1c',
    title: 'Precision Smartwatch (Illustrative Concept — Neutral Studio Finish)',
    verifiedDimsMm: null,
    estimatedDimsMm: { width: 42, depth: 11.5, height: 46 },
    script: `
units("m")
smooth(50)
pivot("center")

strap_ring = cyl(0.030, 0.023, segs=48, axis=x, at=(0, 0.008, 0.032)) | mat("strap", color=(0.18, 0.19, 0.21), metallic=0.05, roughness=0.76) | unwrap()
strap_inner = cyl(0.0245, 0.025, segs=44, axis=x, at=(0, 0.008, 0.032)) | mat("keys", color=(0.24, 0.25, 0.27), metallic=0.06, roughness=0.72) | unwrap()
clasp_bot = box(0.026, 0.015, 0.0055, at=(0, 0.008, 0.0025)) | bevel(all, 0.0014) | mat("accent_metal", color=(0.74, 0.75, 0.78), metallic=0.90, roughness=0.22) | unwrap()
case_body = box(0.041, 0.0115, 0.046, at=(0, -0.022, 0.036)) | bevel(sharp, 0.0046, segs=3) | mat("primary_body", color=(0.76, 0.77, 0.80), metallic=0.90, roughness=0.20) | unwrap()
bezel = box(0.037, 0.0026, 0.042, at=(0, -0.0278, 0.036)) | bevel(sharp, 0.003, segs=3) | mat("keys", color=(0.06, 0.065, 0.075), metallic=0.18, roughness=0.14) | unwrap()
screen = box(0.0335, 0.0018, 0.0385, at=(0, -0.0290, 0.036)) | bevel(sharp, 0.002, segs=2) | mat("screen_glass", color=(0.07, 0.09, 0.14), metallic=0.08, roughness=0.05) | unwrap()
dial_ring = torus(0.0112, 0.0009, segs=40, rings=10) | rot(90, 0, 0) | move(0, -0.0301, 0.036) | mat("accent_trim", color=(0.12, 0.25, 0.69), metallic=0.45, roughness=0.22) | unwrap()
crown = cyl(0.0042, 0.0048, segs=28, axis=x, at=(0.0225, -0.022, 0.044)) | mat("accent_metal", color=(0.78, 0.79, 0.82), metallic=0.92, roughness=0.20) | unwrap()
side_btn = box(0.0026, 0.0046, 0.012, at=(0.0212, -0.022, 0.027)) | bevel(all, 0.0007) | mat("accent_metal", color=(0.74, 0.75, 0.78), metallic=0.90, roughness=0.22) | unwrap()
`
  },
  {
    id: 'speaker',
    productId: '6b28200b19f46361d0db3b27',
    title: 'Portable Acoustic Speaker (Illustrative Concept — Neutral Studio Finish)',
    verifiedDimsMm: null,
    estimatedDimsMm: { width: 136, depth: 136, height: 174 },
    script: `
units("m")
smooth(50)
pivot("center")

foot = cyl(0.064, 0.015, segs=48, at=(0, 0, 0.0075)) | bevel(outer_rim, 0.003, segs=2) | mat("accent_metal", color=(0.24, 0.25, 0.27), metallic=0.35, roughness=0.50) | unwrap()
body = cyl(0.068, 0.156, segs=48, at=(0, 0, 0.090)) | bevel(outer_rim, 0.008, segs=3) | mat("primary_body", color=(0.20, 0.21, 0.23), metallic=0.06, roughness=0.84) | unwrap()
trim_1 = torus(0.0682, 0.0018, segs=48, rings=12) | move(0, 0, 0.028) | mat("accent_trim", color=(0.74, 0.75, 0.78), metallic=0.88, roughness=0.24) | unwrap()
trim_2 = torus(0.0682, 0.0018, segs=48, rings=12) | move(0, 0, 0.152) | mat("accent_trim", color=(0.74, 0.75, 0.78), metallic=0.88, roughness=0.24) | unwrap()
top_cap = cyl(0.059, 0.005, segs=44, at=(0, 0, 0.169)) | mat("keys", color=(0.14, 0.145, 0.155), metallic=0.18, roughness=0.36) | unwrap()
led_ring = torus(0.055, 0.0020, segs=48, rings=14) | move(0, 0, 0.1715) | mat("accent_trim", color=(0.12, 0.25, 0.69), metallic=0.30, roughness=0.20) | unwrap()
btn_center = cyl(0.014, 0.0035, segs=28, at=(0, 0, 0.173)) | mat("accent_metal", color=(0.76, 0.77, 0.80), metallic=0.88, roughness=0.22) | unwrap()
btn_plus = cyl(0.0052, 0.0030, segs=18, at=(0.031, 0, 0.173)) | mat("accent_metal", color=(0.76, 0.77, 0.80), metallic=0.88, roughness=0.22) | unwrap()
btn_minus = cyl(0.0052, 0.0030, segs=18, at=(-0.031, 0, 0.173)) | mat("accent_metal", color=(0.76, 0.77, 0.80), metallic=0.88, roughness=0.22) | unwrap()
`
  }
]

const engine = await scultaMod.loadSculta()
const manifest = []

for (const m of MODELS) {
  const session = engine.createSession()
  session.eval(m.script, { strict: true })
  const glbBytes = session.exportSceneBytes('glb')
  const pngBytes = session.exportViewPngBytes({ scene: true, size: 720, view: 'iso', transparent: true, labels: false })
  session.free?.()

  const glbPath = path.join(modelsDir, `${m.id}.glb`)
  const posterPath = path.join(postersDir, `${m.id}.png`)
  fs.writeFileSync(glbPath, Buffer.from(glbBytes))
  fs.writeFileSync(posterPath, Buffer.from(pngBytes))

  const buf = Buffer.from(glbBytes)
  const jsonLen = buf.readUInt32LE(12)
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'))
  let totalTris = 0
  const minB = [Infinity, Infinity, Infinity]
  const maxB = [-Infinity, -Infinity, -Infinity]
  for (const mesh of gltf.meshes || []) {
    for (const prim of mesh.primitives || []) {
      if (prim.indices !== undefined) {
        totalTris += (gltf.accessors[prim.indices]?.count || 0) / 3
      }
      if (prim.attributes?.POSITION !== undefined) {
        const acc = gltf.accessors[prim.attributes.POSITION]
        if (acc?.min && acc?.max) {
          for (let i = 0; i < 3; i++) {
            minB[i] = Math.min(minB[i], acc.min[i])
            maxB[i] = Math.max(maxB[i], acc.max[i])
          }
        }
      }
    }
  }
  const sizeMm = [
    Number(((maxB[0] - minB[0]) * 1000).toFixed(1)),
    Number(((maxB[1] - minB[1]) * 1000).toFixed(1)),
    Number(((maxB[2] - minB[2]) * 1000).toFixed(1))
  ]
  const info = {
    id: m.id,
    productId: m.productId,
    title: m.title,
    modelUrl: `/models/${m.id}.glb`,
    posterUrl: `/models/posters/${m.id}.png`,
    sizeBytes: buf.length,
    sizeKB: Number((buf.length / 1024).toFixed(1)),
    triangles: Math.round(totalTris),
    meshes: (gltf.meshes || []).length,
    boundingBoxMmXYZ: sizeMm,
    verifiedDimsMm: m.verifiedDimsMm,
    estimatedDimsMm: m.estimatedDimsMm,
    materials: (gltf.materials || []).map((mt) => mt.name),
    khronosCompliantScale: '1:1 meters (glTF 2.0 Metallic-Roughness PBR)',
    generator: gltf.asset?.generator || 'sculta'
  }
  manifest.push(info)
  console.log(`OK ${m.id}.glb -> ${info.sizeKB} KB, ${info.triangles} tris, ${info.meshes} meshes, bbox(mm)=[${sizeMm.join(' × ')}]`)
}

fs.writeFileSync(path.join(modelsDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
console.log(`\nRegenerated ${manifest.length} Khronos 3DC blueprint-driven GLB models + transparent studio posters.`)
