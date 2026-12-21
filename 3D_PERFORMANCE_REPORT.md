# NOVORA — 3D Performance, Memory & Mobile LOD Report

> Measured Live in Headless Chrome (Apple Metal WebGL GPU) against `http://localhost:5005/` (2026-12-21 21:15 IST)

## Executive Measured Benchmarks

| Benchmark | Measured Result | Target / Budget | Status |
|---|---|---|---|
| Desktop Curved Category Archive (`1920×1080`) | **60.7 FPS** (JS Heap: `13 MB`) | ≥ 50 FPS | **PASS** |
| Desktop 3D Product Inspection (`1920×1080`) | **60.6 FPS** (JS Heap: `23 MB`) | ≥ 45 FPS | **PASS** |
| Mobile 3D Product Inspection (`390×844`) | **60.6 FPS** (JS Heap: `16 MB`) | ≥ 30 FPS | **PASS** |
| Average Product Inspection Open + GLB Ready | **1430 ms** (min `1055 ms`, max `1477 ms`) | < 2,000 ms | **PASS** |
| Full 36-Model Desktop Library Footprint | **2.36 MB** (`67.0 KB` avg/model) | < 25 MB | **PASS** |
| Full 36-Model Mobile LOD Footprint | **1.75 MB** (`49.9 KB` avg/model) | < 15 MB | **PASS** |
| Adaptive Mobile LOD Verified (`product-mobile.glb`) | **1 mobile GLB loaded**: `http://localhost:5005/assets/products/6b28200b19f46361d0db3b18/models/product-mobile.glb` | Mobile serves `-mobile.glb` | **PASS** |
| Runtime Console Errors / Page Exceptions across 36/36 | **0 console · 0 exceptions** | 0 errors | **PASS** |
| Admin 3D Asset Console Verification (`/admin/3d-assets`) | **`True`** (`36 / 36` · `0 Mismatch`) | Verified | **PASS** |

## Architecture Optimizations Verified

1. **Zero-Reload Live 3D Blueprint Morph**: `<ProductInspectionScene>` stays mounted across `Product View`, `360° View`, `Live 3D Blueprint`, and `Material View`, morphing cloned PBR materials and pre-built `THREE.EdgesGeometry` outlines smoothly in `useFrame` without re-fetching or re-parsing the GLB.
2. **Lazy On-Demand Loading & GPU Disposal**: Individual product GLBs are loaded ONLY when a product inspection sheet is opened, never preloaded 36-at-once on page start. Unmounting disposes cloned materials, canvas textures, `EdgesGeometry` buffers, and bounding-box cage geometries.
3. **HTTP Immutable Asset Caching**: Express serves `/assets/products` with `Cache-Control: public, max-age=31536000, immutable`, `X-Content-Type-Options: nosniff`, and explicit `Content-Type: model/gltf-binary` for `.glb`.
4. **Adaptive Viewport LOD**: Viewports `< 768px` automatically select `model3d.mobileModelUrl` (`product-mobile.glb`) while desktop selects `model3d.modelUrl` (`product-optimized.glb`).

## Per-Product Live Load Time & Transfer Budget (All 36 Products)

| # | Product | Category | Live Load (ms) | Desktop GLB (KB) | Mobile GLB (KB) | Live 3D Blueprint |
|---:|---|---|---:|---:|---:|---|
| 01 | Fiction Best Seller Novel | Books | 1440 | 21.8 | 21.8 | ✅ Captured |
| 02 | Kindle Paperwhite | Books | 1435 | 19.7 | 19.7 | ✅ Captured |
| 03 | Amazon Echo Dot | Electronics | 1427 | 96.4 | 49.7 | ✅ Captured |
| 04 | Apple Watch Series 10 | Electronics | 1431 | 47.5 | 39.0 | ✅ Captured |
| 05 | Canon EOS Pro Mirrorless Camera | Electronics | 1437 | 97.7 | 62.3 | ✅ Captured |
| 06 | JBL Charge 5 Portable Speaker | Electronics | 1436 | 123.5 | 70.1 | ✅ Captured |
| 07 | Logitech MX Master 3S Mouse | Electronics | 1445 | 50.0 | 40.3 | ✅ Captured |
| 08 | Noise Cancelling Earbuds | Electronics | 1436 | 79.4 | 67.8 | ✅ Captured |
| 09 | Portable Projector Mini | Electronics | 1435 | 41.1 | 38.0 | ✅ Captured |
| 10 | Samsung 55-inch QLED Smart TV | Electronics | 1434 | 19.4 | 19.4 | ✅ Captured |
| 11 | Smartwatch Series 8 | Electronics | 1439 | 86.8 | 68.3 | ✅ Captured |
| 12 | Sony WH-1000XM6 Wireless Headphones | Electronics | 1477 | 150.1 | 94.2 | ✅ Captured |
| 13 | Wireless Charging Pad | Electronics | 1450 | 65.4 | 48.9 | ✅ Captured |
| 14 | Adidas Essentials Hoodie | Fashion | 1433 | 192.7 | 107.5 | ✅ Captured |
| 15 | Men Formal Shirt Slim Fit | Fashion | 1460 | 92.8 | 77.2 | ✅ Captured |
| 16 | Nike Air Force 1 | Fashion | 1055 | 89.0 | 70.2 | ✅ Captured |
| 17 | Women Classic Handbag | Fashion | 1450 | 67.5 | 60.7 | ✅ Captured |
| 18 | PlayStation 5 Console | Gaming | 1428 | 34.4 | 28.5 | ✅ Captured |
| 19 | Razer DeathAdder V3 Pro | Gaming | 1435 | 117.4 | 74.0 | ✅ Captured |
| 20 | Sony PlayStation DualSense Controller | Gaming | 1445 | 65.1 | 57.8 | ✅ Captured |
| 21 | Desk Lamp with USB | Home | 1438 | 32.4 | 28.6 | ✅ Captured |
| 22 | Himalayan Salt Lamp | Home | 1444 | 19.9 | 14.9 | ✅ Captured |
| 23 | Memory Foam Pillow | Home | 1461 | 109.3 | 50.3 | ✅ Captured |
| 24 | Breville Espresso Machine | Kitchen | 1458 | 48.6 | 44.6 | ✅ Captured |
| 25 | KitchenAid Stand Mixer | Kitchen | 1435 | 50.4 | 45.2 | ✅ Captured |
| 26 | Philips Air Fryer XXL | Kitchen | 1447 | 35.7 | 29.3 | ✅ Captured |
| 27 | Portable Blender | Kitchen | 1440 | 40.4 | 36.0 | ✅ Captured |
| 28 | Dell XPS 15 Laptop | Laptops | 1433 | 43.4 | 43.4 | ✅ Captured |
| 29 | HP Pavilion 15 Laptop | Laptops | 1450 | 51.0 | 51.0 | ✅ Captured |
| 30 | MacBook Air M4 | Laptops | 1435 | 45.3 | 43.4 | ✅ Captured |
| 31 | Apple iPhone 16 Pro | Mobiles | 1434 | 38.7 | 38.7 | ✅ Captured |
| 32 | OnePlus 13 | Mobiles | 1445 | 41.0 | 37.5 | ✅ Captured |
| 33 | Samsung Galaxy S25 Ultra | Mobiles | 1448 | 36.9 | 36.9 | ✅ Captured |
| 34 | Road Bike Helmet | Sports | 1427 | 86.9 | 67.0 | ✅ Captured |
| 35 | Running Socks 6-pack | Sports | 1420 | 48.2 | 40.8 | ✅ Captured |
| 36 | The Complete Yoga Mat | Sports | 1454 | 126.7 | 72.6 | ✅ Captured |
