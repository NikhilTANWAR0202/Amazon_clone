# Baseline Project Audit (`PROJECT_AUDIT.md`)

> **Repository:** `NikhilTANWAR0202/Amazon_clone`  
> **Baseline inspected:** `deploy/render` (`75e67d6`, branched from original `main` `be08df6`)  
> **Upgrade branch:** `feature/3d-commerce-upgrade` (isolated local workspace; `main`, `deploy/render`, and existing `amazon_clone` DB preserved untouched)

---

## 1. Existing Architecture Summary

| Layer | Technology (Baseline) | Entry / Key Files |
| :--- | :--- | :--- |
| **Frontend** | React `^19.2.7`, Vite `^5.3.0`, React Router `^6.17.0`, Axios `^1.4.0`, Framer Motion `^12.42.2`, CSS Modules | `client/src/main.jsx`, `client/src/App.jsx`, `client/src/context/{Auth,Cart,Product,Wishlist}Context.jsx`, `client/src/services/api.js` |
| **Backend** | Node.js ESM, Express `^4.22.2`, Mongoose `^7.8.11`, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `express-validator`, `multer`, `razorpay`, `nodemailer` | `server/server.js`, `server/app.js`, `server/routes/*.js`, `server/controllers/*.js`, `server/middleware/*.js`, `server/models/*.js` |
| **Database** | MongoDB (5 collections: `users`, `products`, `carts`, `orders`, `reviews`) | `server/models/{User,Product,Cart,Order,Review}.js`, `server/seed.js` (36 products + dual admin env-var seeding) |
| **Deployment** | Single Render Web Service (`NODE_ENV=production`, Express serves `client/dist` + `/api`) + MongoDB Atlas | `render.yaml`, `package.json` workspaces (`client`, `server`) |

---

## 2. Feature & Quality Baseline Matrix

### Already Working (Preserved)
- Customer registration, login, logout, profile fetch (`httpOnly` JWT cookie + `Authorization: Bearer` fallback).
- Role-protected Admin login (`/admin/login`) + separate owner (`SEED_ADMIN_*`) and HR reviewer (`HR_ADMIN_*`) admin seeding.
- Product listing, search, category browsing, product details (refresh crash already fixed on `deploy/render`), shopping cart with DB sync, wishlist, Cash on Delivery order placement, customer reviews.
- Admin dashboard KPIs, product CRUD, order status update (`PATCH /api/orders/:id/status`), user listing/block/role toggle, sidebar logout.
- Production single-origin serving on Render (`GET /api/health`, `/api`-scoped CORS + rate limit, CSP allowing external images).

### Incomplete / Placeholder / Broken (Fixed in This Upgrade)
1. **Visual Identity & Broken Global CSS (`client/src/styles/global.module.css`):** Imported as a side-effect CSS Module in `main.jsx:9`, which hashes `.container` and `.btn` so 30+ components lose their container/button styles; header `0 Cart` clips on `1280px`; footer links have low contrast (dark blue on dark navy); uses Amazon branding directly instead of an independent portfolio identity.
2. **Homepage Placeholders (`client/src/pages/Home/Home.jsx:34-38`):** Literally renders static text boxes (`"Today's Deals content"`, `"Best Sellers content"`, `"Recommended for you"`) instead of real product collections; hero carousel uses heavy unoptimized `1.8 MB` 4K wallpaper JPGs and low-contrast overlay text.
3. **`ProductContext` Catalog Truncation & Fabricated Fields (`client/src/context/ProductContext.jsx:12,28-30`):** Only fetches `limit=20` of 36 seeded products (so products #21–36 disappear from the homepage and `getProductById` fails on direct links!) and fabricates `prime` and `deliveryDays` client-side instead of reading real product/delivery fields.
4. **Unmounted `<Toaster />` (`client/src/main.jsx`):** `ProductCard.jsx` calls `toast.success()` / `toast.error()`, but `<Toaster />` from `react-hot-toast` is never mounted, so add-to-cart toasts never appear!
5. **Context Nesting Order (`client/src/main.jsx:13-17`):** `CartProvider` wraps `AuthProvider` instead of sitting inside it, so cart sync only fires once on initial mount (not on login/logout!).
6. **Zero 3D Product Infrastructure:** No Three.js / React Three Fiber viewer, no `.glb` models, no optional `model3d` fields in `Product.js`, no WebGL error boundary or reduced-motion fallback.
7. **Admin Dashboard Gaps:** Basic static cards only — no real MongoDB revenue/order/category analytics charts, no pagination/search/filtering across admin orders & users, no product deletion confirmation modal, no 3D asset metadata management, and 3 unused duplicate admin files (`Orders.jsx`, `Products.jsx`, `Users.jsx`).
8. **Critical Backend Security Gaps Remaining After `deploy/render`:**
   - **Client-controlled order prices, GST, shipping, totals & `paymentStatus: 'Paid'`** (`server/controllers/orderController.js:50-119`) — a caller can submit `price: 0.01`, `total: 0.01`, `paymentStatus: 'Paid'`!
   - **Non-atomic stock deduction race condition** (`orderController.js:93-95` — check-then-update TOCTOU allows negative stock under concurrency).
   - **Unescaped RegExp / ReDoS & NoSQL operator injection** (`productController.js:65,72,124,137`, `authController.js`, query parameters).
   - **Missing `validate` middleware on 4 `authRoutes.js` endpoints** (`/login`, `/admin/login`, `/forgot-password`, `/reset-password/:token`).
   - **Express 4 unhandled async rejections** across controllers (no `asyncHandler` wrapper).
   - **Multer upload gaps** (`uploadMiddleware.js`: no MIME/extension allowlist, no file size cap; `updateProduct` overwrites omitted fields and rewrites `/uploads/...` paths to `picsum.photos`).
   - **ESM `dotenv.config()` import hoisting** (`server/server.js:6` runs after static imports, breaking `emailUtil.js` env reads).
   - **Order status UI mismatch** (`Orders.jsx` / `OrderTracking.jsx`).
   - **11 `npm audit` vulnerabilities** (`3 critical, 4 high, 4 moderate` — unused `cloudinary` & `multer-storage-cloudinary`, plus outdated `mongoose`, `nodemailer`, `vite`, `react-router-dom`, `nodemon`).
9. **SEO Gaps:** Static `<title>Amazon — Premium E-Commerce</title>` for every page; no meta description, canonical, Open Graph, JSON-LD (`Product`/`BreadcrumbList`/`CollectionPage`), `/robots.txt`, `/sitemap.xml`, `noindex` on private routes, or real HTTP `404` on invalid `/product/:id`.
10. **Zero Automated Tests:** No backend API test suite, no frontend unit tests, and no E2E regression tests.
11. **Dead Code:** 25+ dead/unused files (including unused `server/config/cloudinary.js`, `server/utils/cloudinary.js`, broken `server/seedProducts.js`, duplicate `client/src/pages/admin/{Orders,Products,Users}.jsx`, etc.).

---

## 3. Baseline Screenshots (Before Upgrade)

Baseline screenshots captured from the verified pre-upgrade application are archived under `docs/screenshots/before/`:
- `homepage_customer.png` — Original hero carousel & clipped header cart indicator
- `homepage_products.png` — Original flat product grid
- `cart_page.png` — Original cart layout
- `admin_login.png`, `admin_dashboard.png`, `admin_products.png`, `admin_orders.png`, `admin_users.png` — Original admin screens

---

## 4. Upgrade Execution Roadmap

1. **Design System (`DESIGN.md` + `tokens.css` + `global.css`):** Establish **Aurelia Market** (independent Amazon-inspired 3D commerce showcase) with Hallmark-compliant OKLCH tokens and WCAG 2.2 AA contrast.
2. **Dependency Hygiene:** Remove unused Cloudinary packages; upgrade `mongoose`, `nodemailer`, `vite`, `react-router-dom`, `nodemon` to achieve **`0 vulnerabilities`** in `npm audit`; install React 19 compatible `three`, `@react-three/fiber@^9`, `@react-three/drei@^10`.
3. **Offline 3D Asset Generation (Sculta) + Reusable R3F Viewer:** Export 5 optimized, watertight `.glb` concept models offline via Sculta, add optional `model3d` fields to `Product.js`, and build lazy-loaded `ProductViewer3D` + lean custom `HeroShaderBackdrop` with WebGL error boundary and reduced-motion fallbacks.
4. **Storefront & Shopping Experience:** Redesign Navbar (with live search suggestions & mobile drawer), 3D Cinematic Hero, real Homepage collections (Trending, Deals, Featured 3D Showcase, Categories, Recently Viewed), tactile CSS Product Cards + Quick View, upgraded Product Details (gallery + 3D toggle + material finish selector + 30-day review trend + sticky buy box), Cart & Checkout, and `<Toaster />`.
5. **Admin Dashboard:** Upgrade KPIs, real MongoDB SVG revenue/status/category charts, search/filter/pagination on products/orders/users, delete confirmation modal, stock alerts, and 3D asset metadata editor.
6. **Backend Security & SEO:** Server-side price recomputation, atomic conditional stock deduction, Razorpay HMAC verification on `Paid` status, NoSQL/regex sanitization, `validate()` on all auth routes, `asyncHandler`, Multer MIME/size validation, CSRF Origin guard, Express SSR SEO metadata/JSON-LD injection, `/robots.txt`, and `/sitemap.xml`.
7. **Performance, Testing & Verification:** Route-level code splitting, WebGL disposal/pause, automated Node test runner backend tests + Vitest frontend tests + Playwright E2E across `360px`–`1920px` viewports + real Core Web Vitals measurement + Hallmark `sloplint.mjs` check.
