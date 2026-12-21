# NOVORA — 3D Product Model Accuracy & Khronos 3D Commerce Audit Report

This report validates the 3 priority blueprint-rebuilt binary glTF 2.0 (`.glb`) product models compiled from verified manufacturer specifications and Khronos 3D Commerce real-time asset guidelines.

## 1. Quantitative Before-vs-After Model Audit

| Product | MongoDB `_id` | Asset | Before (Tris / KB) | After (Tris / KB) | Compiled GLB Bounding Box (mm, X×Y×Z) | Manufacturer Target Spec | Khronos 3DC `<30k` Tris & 1:1m |
| :--- | :--- | :--- | ---: | ---: | :--- | :--- | :--- |
| **Sony WH-1000XM6 Wireless Headphones** | `6b28200b19f46361d0db3b18` | `/models/headphones.glb` | `12,100` / `600.1 KB` | **`9,184` / `456.7 KB`** (`30` meshes) | `183.9 × 104.0 × 83.2` *(in GLB local frame)* | `254 g`, `30 mm` driver, foldable hinge (verified); outer box est. | PASS (`1:1 m`, `-24%` size) |
| **Apple iPhone 16 Pro** | `6b28200b19f46361d0db3b12` | `/models/smartphone.glb` | `1,296` / `97.9 KB` | **`2,556` / `192.5 KB`** (`31` meshes) | **`71.5 × 149.6 × 8.2`** | **`71.5 × 149.6 × 8.25 mm`**, `199 g` (Apple verified) | PASS (`0.05 mm` exact tolerance) |
| **Apple MacBook Air 13-inch (M4)** | `6b28200b19f46361d0db3b15` | `/models/laptop.glb` | `1,264` / `132.6 KB` | **`1,884` / `178.6 KB`** (`30` meshes) | **`304.1 × 203.9 (open) × 215.0`** | **`304.1 × 215.0 × 11.3 mm` closed**, `1.24 kg` (Apple verified) | PASS (`0.0 mm` width/depth error) |

*(Visual before-and-after comparison plate: `docs/screenshots/archive-v3/before_after_models.png`.)*

## 2. Structural & Material Upgrades Verified

### Sony WH-1000XM6 (`headphones.glb`)
- **Geometry:** Upgraded from generic circular drum earcups to contoured **oval earcups (`~96 × 78 mm` est.)** with deep memory-foam ear cushions, recessed woven acoustic driver scrims, wider asymmetric padded headband arch, telescoping stepless sliders, and **brushed metal inward-folding hinge knuckles** (distinctive to WH-1000XM6 vs non-folding WH-1000XM5).
- **Controls & Ports:** Added left-earcup recessed circular Power/BT button, elongated tactile NC/AMB button, bottom `3.5 mm` analog stereo jack ring, right-earcup bottom `USB-C` PD charging port, and 6 external beamforming microphone aperture meshes.
- **Materials:** Replaced artificial obsidian-gold rings with matte soft-touch recycled ABS acoustic shells (`roughness 0.50`, `metallic 0.06`), soft leatherette cushions (`roughness 0.80`), and satin steel hinges (`metallic 0.90`). Genuine colorways: `Black`, `Platinum Silver`, `Midnight Blue`.
- **Honesty Disclosure:** Sony publishes weight (`254 g`) and driver diameter (`30 mm`) officially, not CAD outer millimeters; all exterior millimeter figures are explicitly tagged `(ESTIMATED)` in blueprints and specs.

### Apple iPhone 16 Pro (`smartphone.glb`)
- **Geometry:** Rebuilt from oversized `77 × 160 × 9.0 mm` generic shell to exact Apple-verified **`71.5 × 149.6 × 8.25 mm`** Grade 5 Titanium chassis with micro-contoured beveled rails.
- **Controls & Ports:** Added the signature **flush sapphire Camera Control button** on the lower-right rail, Side Power button, upper-left Action Button + Volume Up/Down, bottom centered **USB-C connector**, and stereo speaker/mic acoustic perforations.
- **Optics & Display:** 6.3-inch ultra-slim OLED border + Dynamic Island + earpiece slit; rear frosted camera plateau housing 3 stepped titanium lens barrels, optical dark sapphire lenses, True Tone Flash, and LiDAR Scanner. Genuine colorways: `Natural Titanium`, `Desert Titanium`, `Black Titanium`, `White Titanium`.

### Apple MacBook Air 13-inch M4 (`laptop.glb`)
- **Geometry:** Rebuilt from oversized `326 × 226 × 13.5 mm` frame to exact Apple-verified **`304.1 × 215.0 × 11.3 mm`** uniform flat CNC aluminum unibody. Removed inaccurate gold strips and side speaker grilles (Air is fanless with concealed hinge audio).
- **Ports & Deck:** Added left-edge recessed **MagSafe 3** + **2× Thunderbolt 4 (USB-C)**, right-edge **3.5 mm headphone jack**, front CNC thumb scoop, 4 recessed feet, black recessed Magic Keyboard well with full-height function row + circular **Touch ID** key + centered satin glass Force Touch trackpad, and top display **12MP Center Stage camera notch**.
- **Runtime Hinge Articulation:** Preserved named `lid`, `bezel`, `display`, `notch`, and `webcam` meshes around hinge axis `(0, 0.099, 0.0092)` so the inspector smoothly animates lid articulation. Genuine colorways: `Sky Blue`, `Midnight`, `Starlight`, `Silver`.

## 3. Khronos 3D Commerce Compliance Checklist
- [x] **Real-world metric scale:** All 3 models authored strictly with `units("m")`; 1 glTF unit = 1 meter.
- [x] **Metallic-Roughness PBR:** Physically plausible dielectric (`0.03–0.10`) vs bare metal (`0.88–0.92`) values; zero neon or synthetic gold color contamination on real products.
- [x] **Web performance budget:** Total GLB payload across all 3 priority models is `827.8 KB` (`13,624` combined triangles), loaded strictly on demand per selected product (never preloaded at startup).
- [x] **No fabricated internals:** Zero speculative exploded PCBs or unverified mechanical CAD drawings; Blueprint View presents only verified external orthographic views and clearly labeled estimated tolerances.
- [x] **Clean authoring pipeline:** Compiled offline via Sculta (`scripts/generate-3d-assets.mjs`); zero GPL authoring code bundled in client or server production builds.
