# Changelog & Deliverables Manifest — `feature/3d-commerce-upgrade`

**Base Branch:** `deploy/render` (`75e67d6`)  
**Active Upgrade Branch:** `feature/3d-commerce-upgrade` (local only — NOT merged into `main` or pushed/deployed pending user approval)  
**Project Identity:** **Aurelia Market** (Independent Amazon-Inspired MERN + 3D E-Commerce Portfolio Demo)

---

## 1. Summary of Major Upgrades

1. **Zero Security Vulnerabilities (`11 → 0`):** Removed dead Cloudinary files, replaced `nodemon` with Node's built-in `--watch`, and upgraded `mongoose@^9.13.6`, `nodemailer@^10.6.8`, `helmet@^8.1.0`, `express-rate-limit@^7.5.0`, `vite@^6.4.6`, `react-router-dom@^7.18.8`, and `axios@^1.9.0`.
2. **Backend Security Hardening:**
   - Server-side price, 18% GST, shipping (`₹0 >= ₹999`, else `₹49`), and total recomputation (`server/controllers/orderController.js`).
   - Atomic conditional MongoDB inventory decrement (`$gte` + `$inc`) with multi-item rollback.
   - Constant-time Razorpay HMAC-SHA256 verification (`crypto.timingSafeEqual`) before setting `paymentStatus: 'Paid'`.
   - Global NoSQL operator & prototype-pollution sanitizer (`sanitizeInputs`), `escapeRegex()`, and production CSRF `Origin`/`Referer` guard (`server/middleware/securityMiddleware.js`).
   - Multer strict JPEG/PNG/WebP allowlist + 5 MB cap + random filenames + `nosniff`.
   - `express-validator` wired onto all 5 auth routes + `authLimiter` + `asyncHandler` + `401` on invalid credentials + `GET /api/auth/session` (eliminates noisy `401` console errors for anonymous guests) + admin self-delete/demote/block guards.
3. **Interactive 3D Commerce Infrastructure:**
   - Strictly offline Sculta WASM generator (`scripts/generate-3d-assets.mjs`) producing 5 optimized `.glb` concept models (`30.6 KB – 277.1 KB`, `296 – 5,608` tris) + 5 studio PNG posters under `client/public/models/`.
   - Reusable lazy-loaded `ProductViewer3D.jsx` (360° orbit, zoom, touch, finish swatches, pause/rotate, reset camera, fullscreen, loading bar, `dpr={[1,1.5]}`, offscreen `frameloop="never"`, GPU disposal, and graceful WebGL-disabled fallback).
   - `HeroStage3D.jsx` + lean custom 40-line GLSL `HeroShaderBackdrop.jsx` (`1,568` tris, zero external HDR requests, full `prefers-reduced-motion` support).
   - Direct `@react-three/drei/core/*` subpath imports eliminating 241 unused modules (including `hls.js`) from the lazy `three-vendor` chunk.
4. **Visual System, Storefront & PDP Redesign (`DESIGN.md`):**
   - Midnight navy navigation + WCAG-AA burnt terracotta accent (`>= 5.2:1` contrast) + tinted warm neutral shopping surfaces (OKLCH tokens in `tokens.css` & `global.css`).
   - Tactile CSS-only product cards with studio 3D renders for 3D-enabled items, `3D View` pills, circular wishlist toggle, Quick View modal, and toast feedback.
   - Upgraded Product Details Page: gallery + lazy 3D View tabs, finish swatches, real 30-day vs all-time review summary, sticky desktop buy box, mobile sticky bottom bar, and related items.
5. **Upgraded Admin Console:**
   - Live MongoDB analytics: net revenue (excluding cancelled), 14-day SVG revenue bar chart, fulfillment status breakdown, category inventory table, and recent orders.
   - Search, category/status/role filtering, `3D Assets Only` toggle, pagination, delete confirmation modals, and optional 3D Concept Model dropdown in Add/Edit Product forms.
6. **Dynamic SSR SEO & Crawl Hygiene:**
   - Express SSR meta/OG/canonical/JSON-LD injection (`WebSite`, `Product`, `Offer`, `BreadcrumbList`, `CollectionPage`), dynamic `/robots.txt` & `/sitemap.xml`, `noindex, nofollow` on all private routes, and real HTTP `404` on invalid `/product/:id`.

---

## 2. Installed, Upgraded & Removed Dependencies

### Root (`package.json`)
- **Kept (`devDependencies`):** `concurrently@^9.1.2`

### Server (`server/package.json`)
| Package | Action | Version |
|---|---|---|
| `mongoose` | Upgraded (`^7` → `^9`) | `^9.13.6` |
| `nodemailer` | Upgraded (`^6` → `^10`) | `^10.6.8` |
| `helmet` | Upgraded | `^8.1.0` |
| `express-rate-limit` | Upgraded | `^7.5.0` |
| `bcryptjs`, `cookie-parser`, `cors`, `dotenv`, `express`, `express-validator`, `jsonwebtoken`, `multer`, `razorpay` | Retained / Patched | `^2.4.3`, `^1.4.7`, `^2.8.6`, `^16.6.1`, `^4.22.2`, `^7.3.2`, `^9.0.3`, `^2.2.0`, `^2.9.8` |
| `cloudinary` | **Removed** (dead + vulnerable) | — |
| `multer-storage-cloudinary` | **Removed** (dead + vulnerable) | — |
| `nodemon` | **Removed** (replaced by `node --watch`) | — |

### Client (`client/package.json`)
| Package | Action | Version |
|---|---|---|
| `three` | **Installed** (3D engine) | `^0.177.0` |
| `@react-three/fiber` | **Installed** (React 19 native R3F v9) | `^9.8.2` |
| `@react-three/drei` | **Installed** (subpath-imported helpers) | `^10.7.9` |
| `vite` | Upgraded (`^5` → `^6`) | `^6.4.6` |
| `@vitejs/plugin-react` | Upgraded | `^4.7.0` |
| `react-router-dom` | Upgraded (`^6` → `^7`) | `^7.18.8` |
| `axios` | Upgraded | `^1.9.0` |
| `react-icons` | Upgraded | `^5.5.0` |
| `react`, `react-dom`, `framer-motion`, `react-hot-toast`, `react-confetti` | Retained | `^19.2.7`, `^19.2.7`, `^12.42.2`, `^2.6.0`, `^6.4.0` |

---

## 3. Complete List of Added, Modified & Deleted Files

### Added Files
- **Documentation & Governance:** `REPOSITORY_INTEGRATION.md`, `PROJECT_AUDIT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `SECURITY_AUDIT.md`, `SEO_REPORT.md`, `PERFORMANCE_REPORT.md`, `TEST_REPORT.md`, `INTERVIEW_GUIDE.md`, `DEPLOYMENT_GUIDE.md`, `CHANGELOG.md`
- **Project-Local ECC Rules/Skills:** `.agents/rules/coding-style.md`, `.agents/rules/security.md`, `.agents/rules/testing-and-performance.md`, `.agents/skills/verification-loop/SKILL.md`
- **Offline 3D Generator & Assets:** `scripts/generate-3d-assets.mjs`, `client/public/models/{headphones,smartwatch,laptop,speaker,smartphone}.glb`, `client/public/models/posters/{headphones,smartwatch,laptop,speaker,smartphone}.png`, `client/public/models/manifest.json`
- **Frontend 3D, Design Tokens & Hooks:** `client/src/styles/tokens.css`, `client/src/styles/global.css`, `client/src/hooks/useSeo.js`, `client/src/components/three/{WebGLErrorBoundary.jsx,HeroShaderBackdrop.jsx,HeroStage3D.jsx,ProductViewer3D.jsx,ProductViewer3D.module.css}`, `client/src/pages/admin/modelPresets.js`
- **Backend Security, SEO & Tests:** `server/utils/asyncHandler.js`, `server/utils/seoInjector.js`, `server/middleware/securityMiddleware.js`, `server/tests/api.test.js`
- **Visual Evidence:** `docs/screenshots/before/*.png` (8 baseline captures), `docs/screenshots/after/*.png` (11 upgraded captures)

### Modified Files
- **Root / Config:** `package.json`, `client/package.json`, `client/index.html`, `client/vite.config.js`, `server/package.json`
- **Backend:** `server/server.js`, `server/app.js`, `server/seed.js`, `server/models/Product.js`, `server/routes/authRoutes.js`, `server/middleware/{authMiddleware,errorMiddleware,uploadMiddleware}.js`, `server/controllers/{adminController,authController,cartController,orderController,productController,reviewController}.js`
- **Frontend:** `client/src/{main,App}.jsx`, `client/src/context/{AuthContext,CartContext,ProductContext}.jsx`, `client/src/components/{Navbar/Navbar.{jsx,module.css},Footer/Footer.{jsx,module.css},ProductCard/ProductCard.{jsx,module.css},ProductGrid/ProductGrid.{jsx,module.css},QuickView/QuickView.{jsx,module.css}}`, `client/src/pages/{Home/Home.{jsx,module.css},ProductDetails/ProductDetails.{jsx,module.css},Products/Products.jsx,Cart/Cart.jsx,Checkout/Checkout.jsx,Checkout/RazorpayCheckout.jsx,Orders/Orders.jsx,Orders/OrderTracking.jsx,PaymentSuccess.jsx,Auth/{Login,Register,ForgotPassword,ResetPassword}.jsx,Profile/Profile.jsx,Wishlist/Wishlist.jsx,SearchResults/SearchResults.jsx,Category/Category.jsx,Categories/Categories.jsx,NotFound/NotFound.jsx}`, `client/src/pages/admin/{Admin.module.css,AdminLogin.jsx,Sidebar.jsx,Navbar.jsx,Dashboard.jsx,AdminProducts.jsx,AddProduct.jsx,EditProduct.jsx,AdminOrders.jsx,AdminUsers.jsx}`

### Deleted Dead / Vulnerable Files
- `server/utils/cloudinary.js`, `server/config/cloudinary.js`, `server/seedProducts.js`, `server/package-lock.json`
- `client/src/pages/admin/{Orders,Products,Users}.jsx`
- `client/src/styles/global.module.css`

---

## 4. Remaining Issues & Honest Limitations

1. **Conceptual 3D Models:** The 5 offline Sculta `.glb` files are stylized hardware concept models (`headphones`, `smartwatch`, `laptop`, `speaker`, `smartphone`) labeled `"Interactive 3D Concept Model"`; non-hardware categories (books, apparel, kitchenware) intentionally use standard 2D product photography.
2. **Legacy Stock Photos on Non-3D Items:** The original 25 non-3D seeded catalog items retain their original `picsum.photos` URLs so existing database structure and user data remain intact. Admins can upload real product images via `/admin/products` at any time.
3. **Render Free Ephemeral Uploads:** Local Multer uploads (`server/uploads/`) work on localhost and awake dynos, but reset on Render Free redeploys unless backed by a Render Persistent Disk or object storage (S3/R2).
4. **Sandbox Payments & Optional SMTP:** Payment checkout is clearly marked as portfolio sandbox/demo mode unless live Razorpay test credentials are configured in `.env`; welcome/reset emails are logged safely when SMTP credentials are absent.
5. **Legacy Unused CSS Modules:** A few legacy untouched CSS modules (e.g., `HomeBanner.module.css`, `HeroCarousel.module.css`, `NavbarBelt.module.css`) remain on disk unused by the new Home/Navbar; they are excluded from the Vite bundle by tree-shaking and can be pruned in a future cleanup PR.
6. **Lazy `three-vendor` Chunk Size:** The lazy `three-vendor` chunk is `284.95 kB` gzip (`1,030.54 kB` raw) because Three.js core + R3F v9 + GLTFLoader live together. It is **never** downloaded on `/cart`, `/checkout`, `/login`, `/admin`, or `/products`, and loads asynchronously after first paint on Home / on tab click on PDP.
