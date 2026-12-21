# NOVORA — Product Blueprint Research & Full 36-Product Catalog Inventory

This document records the live MongoDB catalog audit (`mongodb://127.0.0.1:27017/amazon_clone_3d_test`), official manufacturer reference research, Khronos 3D Commerce modeling standards, and licensing records prior to rebuilding 3D hardware models for the **NOVORA — Curved 3D Product Archive** prototype.

## 1. Live Database Summary (Verified)
- **Total Products:** `36`
- **Total Categories:** `9` (`Books`, `Electronics`, `Fashion`, `Gaming`, `Home`, `Kitchen`, `Laptops`, `Mobiles`, `Sports`)
- **3D-Enabled Product Records:** `11`
- **Priority Rebuilt & Blueprinted Models (Prototype Phase):** `3` (`Sony WH-1000XM6 Wireless Headphones`, `Apple iPhone 16 Pro`, `MacBook Air M4`)
- **Remaining Products:** Preserved with original warm-paper editorial studio imagery or existing illustrative 3D concept assets pending Phase B approval.

## 2. Authoritative Standards & Licensing Records
| Source | URL | Purpose | Usage Rights / Attribution |
| :--- | :--- | :--- | :--- |
| Sony India WH-1000XM6 Product Page | https://www.sony.co.in/headphones/products/wh-1000xm6 | Exterior design, folding hinge mechanism, colorways | Factual reference only; zero Sony photos or CAD redistributed |
| Sony India WH-1000XM6 Specifications | https://www.sony.co.in/electronics/support/wireless-headphones-bluetooth-headphones/wh-1000xm6/specifications | Verified weight (`254 g`), `30 mm` driver, `3.5 mm` jack, `USB-C`, BT 5.3 | Factual technical facts only |
| Apple iPhone 16 Pro Specs | https://www.apple.com/iphone-16-pro/specs/ | Exact dimensions (`149.6 × 71.5 × 8.25 mm`), `199 g`, Camera Control, Titanium | Factual engineering dimensions only |
| Apple Support HT121031 | https://support.apple.com/en-in/121031 | Official verification of iPhone 16 Pro dimensions & ports | Factual technical facts only |
| Apple MacBook Air (M4) Specs | https://www.apple.com/macbook-air/specs/ | Exact dimensions (`304.1 × 215.0 × 11.3 mm`), `1.24 kg`, MagSafe 3 + 2× TB4 + 3.5 mm | Factual engineering dimensions only |
| Apple Support HT122209 | https://support.apple.com/en-in/122209 | Official verification of MacBook Air 13-inch M4 port & display specs | Factual technical facts only |
| Khronos 3D Commerce Guidelines | https://github.com/KhronosGroup/3DC-Asset-Creation/blob/main/asset-creation-guidelines/RealtimeAssetCreationGuidelines.md | 1:1 real-world meter scale, grounded pivot `(0,0,0)`, PBR energy conservation, `< 30k` tris | Apache-2.0 / CC-BY-4.0 standard |
| Khronos glTF PBR Specification | https://www.khronos.org/gltf/pbr/ | Metallic-Roughness glTF 2.0 material model | Khronos Open Standard |
| Khronos glTF Asset Auditor | https://www.khronos.org/blog/khronos-gltf-asset-auditor | Bounding-box, triangle count, accessor & PBR validation checklist | Khronos Open Standard |
| Sculta Offline Geometry Compiler | https://github.com/wrong-nebula/sculta | Authoring-time offline procedural `.glb` export ONLY (never bundled in production app) | GPL-3.0-or-later authoring tool; output `.glb` meshes are original NOVORA data |
| Inter Tight & Newsreader Fonts | https://fonts.google.com/ | Self-hosted WOFF2 typography (`client/public/fonts/`) | SIL Open Font License (OFL 1.1) |

## 3. Priority Product Research Packages (`assets/product-research/`)
- **`6b28200b19f46361d0db3b18` — Sony WH-1000XM6 Wireless Headphones:** `sources.json`, `specifications.json`, `blueprint-front.svg`, `blueprint-side.svg`, `blueprint-top.svg`, `reference-sheet.webp`, `modeling-notes.md`. *(Weight `254 g`, `30 mm` driver, folding hinge, `3.5 mm` + `USB-C` verified; outer millimeter box `~202 × 176 × 82 mm` transparently marked `ESTIMATED`.)*
- **`6b28200b19f46361d0db3b12` — Apple iPhone 16 Pro:** `sources.json`, `specifications.json`, `blueprint-front.svg`, `blueprint-side.svg`, `blueprint-top.svg`, `reference-sheet.webp`, `modeling-notes.md`. *(Outer `149.6 × 71.5 × 8.25 mm`, `199 g`, 6.3" OLED, Camera Control, Action Button, USB-C verified; camera plateau `~35.5 × 36.8 mm` & lens protrusion `~12.6 mm` marked `ESTIMATED`.)*
- **`6b28200b19f46361d0db3b15` — MacBook Air M4:** `sources.json`, `specifications.json`, `blueprint-front.svg`, `blueprint-side.svg`, `blueprint-top.svg`, `reference-sheet.webp`, `modeling-notes.md`. *(Outer `304.1 × 215.0 × 11.3 mm`, `1.24 kg`, 13.6" display notch, MagSafe 3 + 2× Thunderbolt 4 + 3.5 mm verified; lid/base split & trackpad footprint marked `ESTIMATED`.)*

## 4. Complete 36-Product MongoDB Catalog Inventory
| # | MongoDB `_id` | Product Name | Brand | Category | Price (INR) | Stock | 3D Asset | Research / Model Status | Missing Reference Data |
| ---: | :--- | :--- | :--- | :--- | ---: | ---: | :--- | :--- | :--- |
| 1 | `6b28200b19f46361d0db3b22` | Fiction Best Seller Novel | Penguin | Books | ₹19 | 1000 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 2 | `6b28200b19f46361d0db3b21` | Kindle Paperwhite | Amazon | Books | ₹139 | 125 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 3 | `6b28200b19f46361d0db3b26` | Amazon Echo Dot | Amazon | Electronics | ₹49 | 230 | `/models/speaker.glb` | Existing Illustrative 3D Concept (Phase B candidate) | Awaiting Phase B individual blueprint research after visual approval |
| 4 | `6b28200b19f46361d0db3b1c` | Apple Watch Series 10 | Apple | Electronics | ₹399 | 68 | `/models/smartwatch.glb` | Existing Illustrative 3D Concept (Phase B candidate) | Awaiting Phase B individual blueprint research after visual approval |
| 5 | `6b28200b19f46361d0db3b1e` | Canon EOS Pro Mirrorless Camera | Canon | Electronics | ₹1199 | 42 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 6 | `6b28200b19f46361d0db3b27` | JBL Charge 5 Portable Speaker | JBL | Electronics | ₹179 | 80 | `/models/speaker.glb` | Existing Illustrative 3D Concept (Phase B candidate) | Awaiting Phase B individual blueprint research after visual approval |
| 7 | `6b28200b19f46361d0db3b1b` | Logitech MX Master 3S Mouse | Logitech | Electronics | ₹99 | 125 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 8 | `6b28200b19f46361d0db3b2a` | Noise Cancelling Earbuds | SoundPro | Electronics | ₹79 | 260 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 9 | `6b28200b19f46361d0db3b2f` | Portable Projector Mini | ViewSonic | Electronics | ₹199 | 45 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 10 | `6b28200b19f46361d0db3b1d` | Samsung 55-inch QLED Smart TV | Samsung | Electronics | ₹899 | 34 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 11 | `6b28200b19f46361d0db3b2b` | Smartwatch Series 8 | WatchCo | Electronics | ₹249 | 110 | `/models/smartwatch.glb` | Existing Illustrative 3D Concept (Phase B candidate) | Awaiting Phase B individual blueprint research after visual approval |
| 12 | `6b28200b19f46361d0db3b18` | Sony WH-1000XM6 Wireless Headphones | Sony | Electronics | ₹349 | 75 | `/models/headphones.glb` | Priority 1 (Rebuilt & Blueprinted) | Manufacturer omits exterior CAD L×W×H mm (estimated & labeled) |
| 13 | `6b28200b19f46361d0db3b29` | Wireless Charging Pad | Anker | Electronics | ₹29 | 420 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 14 | `6b28200b19f46361d0db3b1f` | Adidas Essentials Hoodie | Adidas | Fashion | ₹69 | 140 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 15 | `6b28200b19f46361d0db3b34` | Men Formal Shirt Slim Fit | Formals | Fashion | ₹39 | 520 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 16 | `6b28200b19f46361d0db3b20` | Nike Air Force 1 | Nike | Fashion | ₹99 | 120 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 17 | `6b28200b19f46361d0db3b35` | Women Classic Handbag | Elegance | Fashion | ₹89 | 140 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 18 | `6b28200b19f46361d0db3b1a` | PlayStation 5 Console | Sony | Gaming | ₹499 | 18 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 19 | `6b28200b19f46361d0db3b28` | Razer DeathAdder V3 Pro | Razer | Gaming | ₹129 | 160 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 20 | `6b28200b19f46361d0db3b19` | Sony PlayStation DualSense Controller | Sony | Gaming | ₹69 | 95 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 21 | `6b28200b19f46361d0db3b30` | Desk Lamp with USB | Bright | Home | ₹29 | 300 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 22 | `6b28200b19f46361d0db3b31` | Himalayan Salt Lamp | Glow | Home | ₹39 | 400 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 23 | `6b28200b19f46361d0db3b33` | Memory Foam Pillow | SleepWell | Home | ₹49 | 400 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 24 | `6b28200b19f46361d0db3b24` | Breville Espresso Machine | Breville | Kitchen | ₹699 | 30 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 25 | `6b28200b19f46361d0db3b23` | KitchenAid Stand Mixer | KitchenAid | Kitchen | ₹399 | 40 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 26 | `6b28200b19f46361d0db3b25` | Philips Air Fryer XXL | Philips | Kitchen | ₹199 | 90 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 27 | `6b28200b19f46361d0db3b32` | Portable Blender | BlendIt | Kitchen | ₹39 | 220 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 28 | `6b28200b19f46361d0db3b16` | Dell XPS 15 Laptop | Dell | Laptops | ₹1449 | 29 | `/models/laptop.glb` | Existing Illustrative 3D Concept (Phase B candidate) | Awaiting Phase B individual blueprint research after visual approval |
| 29 | `6b28200b19f46361d0db3b17` | HP Pavilion 15 Laptop | HP | Laptops | ₹749 | 55 | `/models/laptop.glb` | Existing Illustrative 3D Concept (Phase B candidate) | Awaiting Phase B individual blueprint research after visual approval |
| 30 | `6b28200b19f46361d0db3b15` | MacBook Air M4 | Apple | Laptops | ₹1299 | 58 | `/models/laptop.glb` | Priority 3 (Rebuilt & Blueprinted) | Sub-component tolerances estimated & labeled |
| 31 | `6b28200b19f46361d0db3b12` | Apple iPhone 16 Pro | Apple | Mobiles | ₹1299 | 48 | `/models/smartphone.glb` | Priority 2 (Rebuilt & Blueprinted) | Sub-component tolerances estimated & labeled |
| 32 | `6b28200b19f46361d0db3b14` | OnePlus 13 | OnePlus | Mobiles | ₹799 | 64 | `/models/smartphone.glb` | Existing Illustrative 3D Concept (Phase B candidate) | Awaiting Phase B individual blueprint research after visual approval |
| 33 | `6b28200b19f46361d0db3b13` | Samsung Galaxy S25 Ultra | Samsung | Mobiles | ₹1199 | 35 | `/models/smartphone.glb` | Existing Illustrative 3D Concept (Phase B candidate) | Awaiting Phase B individual blueprint research after visual approval |
| 34 | `6b28200b19f46361d0db3b2c` | Road Bike Helmet | CycleSafe | Sports | ₹59 | 210 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 35 | `6b28200b19f46361d0db3b2e` | Running Socks 6-pack | Stride | Sports | ₹19 | 1000 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
| 36 | `6b28200b19f46361d0db3b2d` | The Complete Yoga Mat | Yogi | Sports | ₹29 | 500 | `2D Studio Asset` | Original Studio Packaging / Editorial Display | No 3D model assigned; uses real studio image & product case |
