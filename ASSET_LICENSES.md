# NOVORA — 3D Asset, Font, Toolchain & Research License Ledger

> Verified: 2026-12-21 21:15 IST | Policy: Zero unlicensed copyrighted 3D models, textures, book interiors, or random stock photographs.

## 1. Authored 3D Product Assets (`assets/products/<id>/`)
- **Authoring Method**: All 36 `.blend` source assemblies, 108 glTF 2.0 `.glb` files (`high`, `optimized`, `mobile`), 144 EEVEE WebP renders, 36 transparent perspective cutouts, 9 Category Collector Case covers, and 252 orthographic SVG blueprints were **100% originally procedurally authored** via Python scripts (`scripts/blender_builders/`) executed inside **Blender 5.2.4 LTS**.
- **Blender License Clarification**: Blender itself is licensed under GNU GPL v3; under the official [Blender Foundation FAQ](https://www.blender.org/about/license/), **output files created with Blender** (`.blend`, exported `.glb`, rendered `.png`/`.webp`, and generated `.svg` blueprints) remain the sole property of their creator and are **not** subject to GPL copyleft.
- **Commercial Trademarks & Product Representation**: Product names and factual technical dimensions (height, width, depth, mass) reflect publicly published manufacturer specifications for educational/portfolio catalog demonstration. No official proprietary CAD files, copyrighted brand textures, or copyrighted book contents are copied or redistributed.

## 2. Open-Source Runtime Dependencies & Standards
| Component | Version / Standard | License | Usage |
|---|---|---|---|
| Three.js | `0.175.x` | MIT | WebGL 3D engine, PBR materials, `EdgesGeometry` Live 3D Blueprint |
| `@react-three/fiber` | `9.x` (React 19 compatible) | MIT | Declarative React Three.js renderer |
| `@react-three/drei` | `10.x` | MIT | `useGLTF`, `OrbitControls`, `Environment`, `ContactShadows`, Ortho/Persp cameras |
| Khronos glTF 2.0 & 3D Commerce | Standard Specification | Apache 2.0 / Khronos Open | 1:1 meter units, Y-up grounded `(0,0,0)` pivot, binary GLB |
| Inter Tight & Newsreader Fonts | Self-hosted WOFF2 (`client/public/fonts/`) | SIL Open Font License (OFL 1.1) | Paper & Cobalt editorial typography |
| Express / Mongoose / Helmet / Multer | Production server dependencies | MIT / BSD | Secure API, magic-byte upload validation, RBAC |

## 3. Zero Unlicensed External Media Audit
- `picsum.photos` references remaining in catalog: **0 / 36**
- Scraped copyrighted e-commerce photos: **0 / 36**
- Third-party Sketchfab/TurboSquid restricted models redistributed: **0 / 36**
