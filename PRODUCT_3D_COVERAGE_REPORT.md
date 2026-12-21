# NOVORA — 3D Product Coverage Report (36 / 36 Products)

> Generated: 2026-12-21 21:15 IST | Branch: `feature/novora-curved-archive` | Scope: Local Test DB (`amazon_clone_3d_test`)

## Executive Coverage Summary

| Metric | Count | Target | Status |
|---|---:|---:|---|
| Total MongoDB Catalog Products | **36** | 36 | **100% COVERED** |
| Unique Product-Specific Blender 3D Models (`.blend` + 3 GLB LODs) | **36 / 36** | 36 | **100% PASS** |
| Exact Mesh-Projected Orthographic Blueprints (7 SVGs/product = 252 SVGs) | **36 / 36** | 36 | **100% PASS** |
| Hardware EEVEE Warm-Paper Studio Renders (4 views/product = 144 WebPs) | **36 / 36** | 36 | **100% PASS** |
| Live Interactive 3D Blueprint Screenshots Captured in WebGL | **36 / 36** | 36 | **100% PASS** |
| Strict 1-to-1 Product-ID Mapping Verification | **36 / 36** | 36 | **0 MISMATCHES** |
| Unrelated Fallback Models / Random Placeholders | **0** | 0 | **100% CLEAN** |

## Complete 36-Product 12-Column Audit Checklist

| # | Product | Category | Research | Blueprint (7 SVGs) | 3D Model (3 LODs) | Live 3D BP | Mapping | Proportions | Materials | Anim Rig | Mobile LOD | Load (ms) |
|---:|---|---|---|---|---|---|---|---|---|---|---|---:|
| 01 | Fiction Best Seller Novel | Books | ✅ | ✅ 7 SVGs | ✅ 504 tris | ✅ | ✅ 1:1 | STANDARD | ✅ PBR | `book_cover` | ✅ 21KB | 1440 |
| 02 | Kindle Paperwhite | Books | ✅ | ✅ 7 SVGs | ✅ 412 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `turntable` | ✅ 19KB | 1435 |
| 03 | Amazon Echo Dot | Electronics | ✅ | ✅ 7 SVGs | ✅ 5160 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `turntable` | ✅ 49KB | 1427 |
| 04 | Apple Watch Series 10 | Electronics | ✅ | ✅ 7 SVGs | ✅ 2296 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `watch_turn` | ✅ 38KB | 1431 |
| 05 | Canon EOS Pro Mirrorless Camera | Electronics | ✅ | ✅ 7 SVGs | ✅ 5092 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `turntable` | ✅ 62KB | 1437 |
| 06 | JBL Charge 5 Portable Speaker | Electronics | ✅ | ✅ 7 SVGs | ✅ 6960 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `turntable` | ✅ 70KB | 1436 |
| 07 | Logitech MX Master 3S Mouse | Electronics | ✅ | ✅ 7 SVGs | ✅ 2448 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `mouse_wheel` | ✅ 40KB | 1445 |
| 08 | Noise Cancelling Earbuds | Electronics | ✅ | ✅ 7 SVGs | ✅ 4252 tris | ✅ | ✅ 1:1 | ESTIMATED | ✅ PBR | `case_lid` | ✅ 67KB | 1436 |
| 09 | Portable Projector Mini | Electronics | ✅ | ✅ 7 SVGs | ✅ 1300 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `turntable` | ✅ 37KB | 1435 |
| 10 | Samsung 55-inch QLED Smart TV | Electronics | ✅ | ✅ 7 SVGs | ✅ 804 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `turntable` | ✅ 19KB | 1434 |
| 11 | Smartwatch Series 8 | Electronics | ✅ | ✅ 7 SVGs | ✅ 4492 tris | ✅ | ✅ 1:1 | ESTIMATED | ✅ PBR | `watch_turn` | ✅ 68KB | 1439 |
| 12 | Sony WH-1000XM6 Wireless Headphones | Electronics | ✅ | ✅ 7 SVGs | ✅ 8716 tris | ✅ | ✅ 1:1 | ESTIMATED | ✅ PBR | `headphones_float` | ✅ 94KB | 1477 |
| 13 | Wireless Charging Pad | Electronics | ✅ | ✅ 7 SVGs | ✅ 3420 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `turntable` | ✅ 48KB | 1450 |
| 14 | Adidas Essentials Hoodie | Fashion | ✅ | ✅ 7 SVGs | ✅ 11080 tris | ✅ | ✅ 1:1 | STANDARD | ✅ PBR | `cloth_sway` | ✅ 107KB | 1433 |
| 15 | Men Formal Shirt Slim Fit | Fashion | ✅ | ✅ 7 SVGs | ✅ 4756 tris | ✅ | ✅ 1:1 | STANDARD | ✅ PBR | `cloth_sway` | ✅ 77KB | 1460 |
| 16 | Nike Air Force 1 | Fashion | ✅ | ✅ 7 SVGs | ✅ 4696 tris | ✅ | ✅ 1:1 | STANDARD | ✅ PBR | `turntable` | ✅ 70KB | 1055 |
| 17 | Women Classic Handbag | Fashion | ✅ | ✅ 7 SVGs | ✅ 3840 tris | ✅ | ✅ 1:1 | ESTIMATED | ✅ PBR | `turntable` | ✅ 60KB | 1450 |
| 18 | PlayStation 5 Console | Gaming | ✅ | ✅ 7 SVGs | ✅ 1428 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `turntable` | ✅ 28KB | 1428 |
| 19 | Razer DeathAdder V3 Pro | Gaming | ✅ | ✅ 7 SVGs | ✅ 5224 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `mouse_wheel` | ✅ 73KB | 1435 |
| 20 | Sony PlayStation DualSense Controller | Gaming | ✅ | ✅ 7 SVGs | ✅ 3428 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `turntable` | ✅ 57KB | 1445 |
| 21 | Desk Lamp with USB | Home | ✅ | ✅ 7 SVGs | ✅ 1380 tris | ✅ | ✅ 1:1 | ESTIMATED | ✅ PBR | `lamp_tilt` | ✅ 28KB | 1438 |
| 22 | Himalayan Salt Lamp | Home | ✅ | ✅ 7 SVGs | ✅ 1000 tris | ✅ | ✅ 1:1 | ESTIMATED | ✅ PBR | `turntable` | ✅ 14KB | 1444 |
| 23 | Memory Foam Pillow | Home | ✅ | ✅ 7 SVGs | ✅ 6096 tris | ✅ | ✅ 1:1 | STANDARD | ✅ PBR | `turntable` | ✅ 50KB | 1461 |
| 24 | Breville Espresso Machine | Kitchen | ✅ | ✅ 7 SVGs | ✅ 2244 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `turntable` | ✅ 44KB | 1458 |
| 25 | KitchenAid Stand Mixer | Kitchen | ✅ | ✅ 7 SVGs | ✅ 2324 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `mixer_tilt` | ✅ 45KB | 1435 |
| 26 | Philips Air Fryer XXL | Kitchen | ✅ | ✅ 7 SVGs | ✅ 1708 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `drawer_slide` | ✅ 29KB | 1447 |
| 27 | Portable Blender | Kitchen | ✅ | ✅ 7 SVGs | ✅ 1992 tris | ✅ | ✅ 1:1 | ESTIMATED | ✅ PBR | `blade_spin` | ✅ 35KB | 1440 |
| 28 | Dell XPS 15 Laptop | Laptops | ✅ | ✅ 7 SVGs | ✅ 1476 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `laptop_hinge` | ✅ 43KB | 1433 |
| 29 | HP Pavilion 15 Laptop | Laptops | ✅ | ✅ 7 SVGs | ✅ 1924 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `laptop_hinge` | ✅ 50KB | 1450 |
| 30 | MacBook Air M4 | Laptops | ✅ | ✅ 7 SVGs | ✅ 1692 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `laptop_hinge` | ✅ 43KB | 1435 |
| 31 | Apple iPhone 16 Pro | Mobiles | ✅ | ✅ 7 SVGs | ✅ 1732 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `phone_turn` | ✅ 38KB | 1434 |
| 32 | OnePlus 13 | Mobiles | ✅ | ✅ 7 SVGs | ✅ 1808 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `phone_turn` | ✅ 37KB | 1445 |
| 33 | Samsung Galaxy S25 Ultra | Mobiles | ✅ | ✅ 7 SVGs | ✅ 1508 tris | ✅ | ✅ 1:1 | VERIFIED | ✅ PBR | `phone_turn` | ✅ 36KB | 1448 |
| 34 | Road Bike Helmet | Sports | ✅ | ✅ 7 SVGs | ✅ 4568 tris | ✅ | ✅ 1:1 | ESTIMATED | ✅ PBR | `turntable` | ✅ 67KB | 1427 |
| 35 | Running Socks 6-pack | Sports | ✅ | ✅ 7 SVGs | ✅ 2920 tris | ✅ | ✅ 1:1 | ESTIMATED | ✅ PBR | `turntable` | ✅ 40KB | 1420 |
| 36 | The Complete Yoga Mat | Sports | ✅ | ✅ 7 SVGs | ✅ 8564 tris | ✅ | ✅ 1:1 | STANDARD | ✅ PBR | `turntable` | ✅ 72KB | 1454 |
