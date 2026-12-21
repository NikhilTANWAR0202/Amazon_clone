# NOVORA — Strict 1-to-1 Product-to-Model Mapping Audit

> Audited Live on `http://localhost:5005/` (2026-12-21 21:15 IST) | Result: **36 / 36 VERIFIED · 0 MISMATCHES**

## Root-Cause Fix for Recording Defect (`0:30–0:35` Razer DeathAdder V3 Pro)

- **Previous Bug**: In the earlier prototype (`scripts/generate-archive-artwork.py`), `detect_kind()` ended with a catch-all `return "headphones"` fallback, and `server/seed.js` used broad regex matching across only 5 generic GLB files. Any unmatched gaming peripheral inherited a headphone illustration/model.
- **Permanent Architectural Fix**:
  1. Every product now owns an immutable per-ID asset directory: `assets/products/<mongodb-object-id>/{models,renders,blueprints,research}`.
  2. `scripts/sync_36_products_to_db.mjs` and `server/seed.js` bind assets strictly by exact product `_id` / `slug` from `assets/products/library_manifest.json`.
  3. `ProductInspectionScene.jsx` and `archiveConfig.js` contain **ZERO fallback guesses**: if a product lacks its own `modelUrl`, an explicit unavailable notice is shown instead of substituting another object.
  4. `GET /api/admin/3d-assets` continuously verifies on disk that every MongoDB product's `modelUrl` and `blueprintUrl` start with `/assets/products/<product._id>/`.

## Complete 36/36 Live MongoDB & Runtime Verification Table

| # | MongoDB `_id` | Product Title | Category | Desktop GLB URL | Blueprint URL | Live Status |
|---:|---|---|---|---|---|---|
| 01 | `6b28200b19f46361d0db3b22` | Fiction Best Seller Novel | Books | `/assets/products/6b28200b19f46361d0db3b22/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b22/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 02 | `6b28200b19f46361d0db3b21` | Kindle Paperwhite | Books | `/assets/products/6b28200b19f46361d0db3b21/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b21/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 03 | `6b28200b19f46361d0db3b26` | Amazon Echo Dot | Electronics | `/assets/products/6b28200b19f46361d0db3b26/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b26/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 04 | `6b28200b19f46361d0db3b1c` | Apple Watch Series 10 | Electronics | `/assets/products/6b28200b19f46361d0db3b1c/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b1c/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 05 | `6b28200b19f46361d0db3b1e` | Canon EOS Pro Mirrorless Camera | Electronics | `/assets/products/6b28200b19f46361d0db3b1e/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b1e/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 06 | `6b28200b19f46361d0db3b27` | JBL Charge 5 Portable Speaker | Electronics | `/assets/products/6b28200b19f46361d0db3b27/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b27/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 07 | `6b28200b19f46361d0db3b1b` | Logitech MX Master 3S Mouse | Electronics | `/assets/products/6b28200b19f46361d0db3b1b/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b1b/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 08 | `6b28200b19f46361d0db3b2a` | Noise Cancelling Earbuds | Electronics | `/assets/products/6b28200b19f46361d0db3b2a/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b2a/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 09 | `6b28200b19f46361d0db3b2f` | Portable Projector Mini | Electronics | `/assets/products/6b28200b19f46361d0db3b2f/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b2f/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 10 | `6b28200b19f46361d0db3b1d` | Samsung 55-inch QLED Smart TV | Electronics | `/assets/products/6b28200b19f46361d0db3b1d/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b1d/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 11 | `6b28200b19f46361d0db3b2b` | Smartwatch Series 8 | Electronics | `/assets/products/6b28200b19f46361d0db3b2b/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b2b/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 12 | `6b28200b19f46361d0db3b18` | Sony WH-1000XM6 Wireless Headphones | Electronics | `/assets/products/6b28200b19f46361d0db3b18/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b18/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 13 | `6b28200b19f46361d0db3b29` | Wireless Charging Pad | Electronics | `/assets/products/6b28200b19f46361d0db3b29/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b29/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 14 | `6b28200b19f46361d0db3b1f` | Adidas Essentials Hoodie | Fashion | `/assets/products/6b28200b19f46361d0db3b1f/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b1f/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 15 | `6b28200b19f46361d0db3b34` | Men Formal Shirt Slim Fit | Fashion | `/assets/products/6b28200b19f46361d0db3b34/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b34/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 16 | `6b28200b19f46361d0db3b20` | Nike Air Force 1 | Fashion | `/assets/products/6b28200b19f46361d0db3b20/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b20/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 17 | `6b28200b19f46361d0db3b35` | Women Classic Handbag | Fashion | `/assets/products/6b28200b19f46361d0db3b35/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b35/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 18 | `6b28200b19f46361d0db3b1a` | PlayStation 5 Console | Gaming | `/assets/products/6b28200b19f46361d0db3b1a/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b1a/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 19 | `6b28200b19f46361d0db3b28` | Razer DeathAdder V3 Pro | Gaming | `/assets/products/6b28200b19f46361d0db3b28/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b28/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 20 | `6b28200b19f46361d0db3b19` | Sony PlayStation DualSense Controller | Gaming | `/assets/products/6b28200b19f46361d0db3b19/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b19/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 21 | `6b28200b19f46361d0db3b30` | Desk Lamp with USB | Home | `/assets/products/6b28200b19f46361d0db3b30/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b30/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 22 | `6b28200b19f46361d0db3b31` | Himalayan Salt Lamp | Home | `/assets/products/6b28200b19f46361d0db3b31/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b31/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 23 | `6b28200b19f46361d0db3b33` | Memory Foam Pillow | Home | `/assets/products/6b28200b19f46361d0db3b33/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b33/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 24 | `6b28200b19f46361d0db3b24` | Breville Espresso Machine | Kitchen | `/assets/products/6b28200b19f46361d0db3b24/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b24/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 25 | `6b28200b19f46361d0db3b23` | KitchenAid Stand Mixer | Kitchen | `/assets/products/6b28200b19f46361d0db3b23/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b23/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 26 | `6b28200b19f46361d0db3b25` | Philips Air Fryer XXL | Kitchen | `/assets/products/6b28200b19f46361d0db3b25/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b25/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 27 | `6b28200b19f46361d0db3b32` | Portable Blender | Kitchen | `/assets/products/6b28200b19f46361d0db3b32/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b32/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 28 | `6b28200b19f46361d0db3b16` | Dell XPS 15 Laptop | Laptops | `/assets/products/6b28200b19f46361d0db3b16/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b16/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 29 | `6b28200b19f46361d0db3b17` | HP Pavilion 15 Laptop | Laptops | `/assets/products/6b28200b19f46361d0db3b17/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b17/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 30 | `6b28200b19f46361d0db3b15` | MacBook Air M4 | Laptops | `/assets/products/6b28200b19f46361d0db3b15/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b15/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 31 | `6b28200b19f46361d0db3b12` | Apple iPhone 16 Pro | Mobiles | `/assets/products/6b28200b19f46361d0db3b12/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b12/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 32 | `6b28200b19f46361d0db3b14` | OnePlus 13 | Mobiles | `/assets/products/6b28200b19f46361d0db3b14/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b14/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 33 | `6b28200b19f46361d0db3b13` | Samsung Galaxy S25 Ultra | Mobiles | `/assets/products/6b28200b19f46361d0db3b13/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b13/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 34 | `6b28200b19f46361d0db3b2c` | Road Bike Helmet | Sports | `/assets/products/6b28200b19f46361d0db3b2c/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b2c/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 35 | `6b28200b19f46361d0db3b2e` | Running Socks 6-pack | Sports | `/assets/products/6b28200b19f46361d0db3b2e/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b2e/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
| 36 | `6b28200b19f46361d0db3b2d` | The Complete Yoga Mat | Sports | `/assets/products/6b28200b19f46361d0db3b2d/models/product-optimized.glb` | `/assets/products/6b28200b19f46361d0db3b2d/blueprints/complete-blueprint.svg` | ✅ 1:1 VERIFIED |
