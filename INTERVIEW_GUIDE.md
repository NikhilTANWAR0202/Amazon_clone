# HR & Technical Interview Guide — Aurelia Market (MERN + Interactive 3D E-Commerce)

> Every file path, function name, middleware, model field, and API endpoint in this guide maps directly to this repository (`feature/3d-commerce-upgrade`). Zero invented features, zero exposed credentials.

---

## 1. 60-Second Project Elevator Pitch

> "I upgraded my full-stack MERN e-commerce project into **Aurelia Market** — an independent Amazon-inspired shopping platform combining practical e-commerce usability with lazy-loaded interactive 3D product inspection. The frontend uses React 19, Vite 6, React Router 7, CSS Modules with OKLCH design tokens, and React Three Fiber v9 with five offline-generated `.glb` concept models. The backend uses Node.js, Express 4, MongoDB, and Mongoose 9 with bcrypt password hashing (12 rounds), HttpOnly JWT cookies, role-based admin authorization, server-side price and tax recomputation, atomic conditional inventory updates, Razorpay HMAC-SHA256 signature verification, dynamic server-side SEO/JSON-LD injection, and zero `npm audit` vulnerabilities."

---

## 2. End-to-End Architecture & Request Flows

### System Overview

```mermaid
flowchart LR
  Browser["React 19 SPA + Lazy R3F 3D Canvas"]
  Express["Express 4 Server (server/app.js)"]
  Sec["Helmet CSP + sanitizeInputs + CSRF Origin Guard"]
  AuthMW["protect (JWT) + admin (RBAC)"]
  Ctrl["Controllers (auth, product, cart, order, admin, review)"]
  SEO["seoInjector.js (SSR Meta + JSON-LD + /sitemap.xml)"]
  DB[("MongoDB + Mongoose 9")]
  Static["Static Assets (/assets, /models/*.glb, /uploads)"]

  Browser -->|"HTML / SEO Routes"| Express
  Express --> SEO
  SEO --> DB
  Browser -->|"/models/*.glb (immutable cache)"| Static
  Browser -->|"/api/* (HttpOnly Cookie + JSON)"| Express
  Express --> Sec --> AuthMW --> Ctrl --> DB
```

---

## 3. Authentication & Password Security — Step by Step

### A. User Registration (`POST /api/auth/register`)

1. **Frontend form (`client/src/pages/Auth/Register.jsx`):** Collects `firstName`, `lastName`, `email`, and `password`, then calls `register(...)` from `client/src/context/AuthContext.jsx`, which sends `POST /api/auth/register` via Axios (`client/src/services/api.js` with `withCredentials: true`).
2. **Transport & Security Middleware (`server/app.js` → `server/routes/authRoutes.js`):**
   - `express.json({ limit: '1mb' })` parses the JSON payload.
   - `sanitizeInputs` (`server/middleware/securityMiddleware.js`) strips any keys starting with `$`, containing `.`, or `__proto__`/`constructor`/`prototype` to block NoSQL operator injection and prototype pollution.
   - `authLimiter` (`express-rate-limit`) restricts brute-force bursts to 30 attempts per 15 minutes per IP.
   - `express-validator` verifies `firstName`, `lastName`, valid `email`, and `password` length `>= 6`.
3. **Password Hashing (`server/controllers/authController.js` → `register`):**
   - Normalizes email (`trim().toLowerCase()`) and checks duplicates via `User.findOne({ email })`.
   - Calls `await bcrypt.hash(String(password), 12)` (`bcryptjs`).
   - **Why bcrypt + 12 salt rounds?** A unique cryptographic random salt is generated per user and stored inside the resulting `$2a$12$...` string, so identical passwords produce different hashes (blocking rainbow tables). Cost factor `12` runs $2^{12} = 4,096$ key-stretching iterations, slowing offline brute-force attacks while keeping normal sign-ups fast (~250–350 ms).
   - **Hashing vs Encryption vs Encoding:** Hashing (bcrypt) is **one-way** — you can never decrypt a stored password back to plaintext. Encryption (AES/TLS) is **two-way** with a key. Encoding (Base64/URL encoding) is a **reversible format change** with zero secrecy.
4. **Database Storage (`server/models/User.js`):**
   - Saves `{ firstName, lastName, email, password: hashed, role: 'user', verificationToken }` into the MongoDB `users` collection. Notice `role` is hardcoded to `'user'` server-side — even if an attacker sends `{ role: 'admin' }`, it is ignored.
5. **JWT Issuance & HttpOnly Cookie (`server/utils/tokenUtil.js` → `signToken`, `authController.js` → `createTokenCookie`):**
   - Signs a compact JWT (`Header.Payload.Signature`, HS256 using `process.env.JWT_SECRET`, expires in `7d`) containing only `{ id: user._id, role: user.role }`.
   - Sets it in an `HttpOnly`, `SameSite=Lax`, HTTPS-`Secure` cookie (`res.cookie('token', token, ...)`), so browser JavaScript cannot read the cookie if an XSS bug ever existed.

### B. User Login (`POST /api/auth/login`)

1. Looks up user by normalized lowercase `email`.
2. Checks `user.blocked` (`403 Forbidden` if blocked).
3. Verifies password with `await bcrypt.compare(String(password), user.password)` — extracts the stored salt from the hash, re-hashes the submitted password with that salt, and compares in constant time.
4. Returns `401 Unauthorized` with a generic `"Invalid credentials"` message on mismatch (prevents confirming whether an email exists).
5. Sets fresh `HttpOnly` JWT cookie on success and returns safe user fields (never `password`).

### C. Protected Routes & Admin Authorization (RBAC)

```mermaid
sequenceDiagram
  participant Client as Browser
  participant Protect as protect (authMiddleware.js)
  participant AdminMW as admin (adminMiddleware.js)
  participant DB as MongoDB User
  participant Ctrl as adminController.js

  Client->>Protect: GET /api/admin/stats (Cookie: token=JWT)
  Protect->>Protect: jwt.verify(token, JWT_SECRET)
  Protect->>DB: User.findById(decoded.id).select('-password')
  alt Missing/Expired Token or Blocked User
    Protect-->>Client: 401 Unauthorized / 403 Forbidden
  else Valid Authenticated User
    Protect->>AdminMW: req.user attached
    alt req.user.role !== 'admin'
      AdminMW-->>Client: 403 Access denied. Admin only.
    else req.user.role === 'admin'
      AdminMW->>Ctrl: Execute admin handler
      Ctrl-->>Client: 200 JSON Analytics
    end
  end
```

- **Why hiding an Admin UI button is NEVER enough:** `client/src/routes/AdminRoute.jsx` only controls UI navigation. Every single endpoint under `/api/admin/*` mounts `router.use(protect, admin)` (`server/routes/adminRoutes.js`), so calling `curl /api/admin/stats` or tampering with `localStorage` without a real admin JWT cookie is rejected with `401` or `403` directly by Express.
- **Live DB Re-check:** `protect` (`server/middleware/authMiddleware.js`) queries MongoDB on every request so if an admin blocks a user or revokes admin role, access terminates immediately rather than waiting 7 days for JWT expiration.
- **Logout (`POST /api/auth/logout`):** Clears the `token` cookie (`res.clearCookie('token', cookieOptions(req))`) and `AuthContext.logout()` resets React state and clears `localStorage`.

---

## 4. Shopping Flow, Server-Side Price Validation & Atomic Inventory

### A. Product Catalog & Search
- **API:** `GET /api/products` (`server/controllers/productController.js` → `getProducts`) supports `q`, `category`, `has3d=true`, `minPrice`, `maxPrice`, `rating`, `inStock`, `sort`, `page`, and `limit` (capped at `<= 100`).
- **Regex Safety:** User search strings pass through `escapeRegex()` before `new RegExp(...)` so special characters like `[` or `(` cannot crash MongoDB or cause ReDoS.
- **Navbar Suggestions:** `client/src/components/Navbar/Navbar.jsx` debounces keystrokes (220 ms) and hits `GET /api/products/search?q=...&limit=6`.

### B. Shopping Cart (`client/src/context/CartContext.jsx` + `server/controllers/cartController.js`)
- Guest users persist cart items in `localStorage`.
- Logged-in users automatically sync with MongoDB (`Cart` model: `{ user: ObjectId, items: [{ product: ObjectId, qty }] }`) via `/api/cart`, `/api/cart/add`, `/api/cart/update`, `/api/cart/remove`, `/api/cart/clear`.
- Backend enforces integer quantity bounds `1..50` (`400` on invalid quantities).

### C. Order Creation, Anti-Tampering Price Check & Atomic Stock (`POST /api/orders`)
Implemented in `server/controllers/orderController.js` → `createOrder`:

1. **Duplicate Item Merging:** `extractMergedItems(items)` validates every `productId` as a valid MongoDB `ObjectId`, enforces `1..50` integer quantities, and sums duplicate product lines so a shopper cannot bypass stock limits by listing the same ID twice.
2. **Atomic Conditional Inventory Decrement:**
   ```js
   const updated = await Product.findOneAndUpdate(
     { _id: reqItem.productId, stock: { $gte: reqItem.quantity } },
     { $inc: { stock: -reqItem.quantity } },
     { returnDocument: 'after' }
   )
   ```
   - Because MongoDB executes `findOneAndUpdate` atomically per document, two concurrent buyers cannot race each other into negative stock.
   - If a later item in a multi-item cart has insufficient stock, a `catch` block immediately rolls back (`$inc: { stock: +d.quantity }`) every previously decremented item!
3. **Zero-Trust Server-Side Pricing:**
   - The server **completely ignores** `price`, `gst`, `shippingCost`, `discount`, `total`, and `paymentStatus` sent from the browser.
   - Prices are read directly from the updated MongoDB `Product` documents.
   - Server computes `subtotal`, `gst = round2(subtotal * 0.18)`, `shippingCost = subtotal >= 999 ? 0 : 49`, and `total = round2(subtotal + gst + shippingCost)`.
4. **Payment Verification:**
   - `paymentStatus` defaults to `'Pending'`. It is set to `'Paid'` **only** if `verifyRazorpaySignature()` validates the HMAC-SHA256 signature (`orderId|paymentId` signed with `RAZORPAY_KEY_SECRET`) using constant-time `crypto.timingSafeEqual`.
5. **Order Ownership (IDOR Prevention):**
   - `GET /api/orders/:id` verifies `String(order.user) === String(req.user._id) || req.user.role === 'admin'`, returning `403 Forbidden` if another customer probes the URL.

---

## 5. Interactive 3D Rendering System (React Three Fiber + Sculta GLB + Custom GLSL)

### A. Offline 3D Asset Pipeline (`scripts/generate-3d-assets.mjs`)
- **Tooling:** Runs Sculta's local WASM CAD engine strictly **offline** during development (never bundled into the web app, preserving clean GPLv3 separation and zero runtime overhead).
- **Output:** 5 lightweight binary `.glb` files (`30.6 KB – 277.1 KB`, `296 – 5,608` triangles) + 5 transparent 640×640 studio `.png` posters in `client/public/models/`. Every 3D viewer explicitly displays an `"Interactive 3D Concept Model"` badge so no generic model is misrepresented as an exact real-world manufacturer CAD file.

### B. How React Three Fiber Renders a 3D Product (`client/src/components/three/ProductViewer3D.jsx`)
1. **Route & Tab Lazy Loading:** `ProductDetails.jsx` loads `ProductViewer3D` via `React.lazy()` **only** when the shopper switches to the `"Interactive 3D View"` tab. Shopping routes (`/cart`, `/checkout`, `/admin`, `/login`) never download Three.js (`three-vendor`).
2. **Direct Subpath Imports:** Imports individual helpers (`@react-three/drei/core/OrbitControls`, `Gltf`, `Environment`, `Lightformer`, `ContactShadows`, `Center`, `Progress`) instead of barrel imports — eliminating 241 unused modules (including `hls.js`) from the production bundle.
3. **GLB Loading & Material Cloning:** `useGLTF(safeUrl)` loads the `.glb` binary from `/models/*.glb` (served with `Content-Type: model/gltf-binary` and `max-age=31536000, immutable`). On mount, `scene.clone(true)` clones meshes and materials so switching finish swatches (`Midnight Navy`, `Brushed Silver`, `Warm Copper`) mutates only the local instance without polluting cached scenes.
4. **Studio Lighting & Shadows:** Uses procedural `<Environment>` with three `<Lightformer>` softboxes (overhead key, right fill, warm amber rim) + directional light + `<ContactShadows>` — **zero external `.hdr` network requests** (strict CSP compliant).
5. **Camera Controls:** `<OrbitControls>` supports 360° drag rotation, pinch/scroll zoom (`minDistance={1.9}`, `maxDistance={5.4}`), optional auto-rotate (automatically disabled when `prefers-reduced-motion: reduce`), `Reset` camera button, and Fullscreen toggle.
6. **Performance & GPU Safety:**
   - Capped `dpr={[1, 1.5]}`.
   - `IntersectionObserver` (`useInViewport`) pauses rendering (`frameloop="never"`) whenever the canvas scrolls off-screen.
   - `useEffect` cleanup disposes cloned geometries/materials on unmount to prevent WebGL memory leaks.
   - `WebGLErrorBoundary` + `detectWebGLSupport()` automatically fall back to the crisp 2D studio poster image + `"View Product Photos"` button whenever WebGL is unavailable or crashes.

### C. Custom Hero Shader (`client/src/components/three/HeroShaderBackdrop.jsx`)
- Instead of bundling the heavyweight `@shadergradient/react` package (which fetched external `.hdr` files and had 73K-tri geometry), we built a **40-line custom GLSL `ShaderMaterial`** on a `1,568`-triangle plane (`28×28` segments) running smooth midnight-navy and controlled warm-amber noise waves behind the floating 3D hero model, paused when off-screen or when `prefers-reduced-motion` is enabled.

---

## 6. Performance, SEO & Render Deployment Highlights

- **Bundle Splitting (`client/vite.config.js`):** Splits `react-vendor`, `three-vendor`, and lazy route chunks. Initial JS gzip dropped from **178.83 kB → 132.16 kB** (-26%), initial CSS gzip dropped from **8.26 kB → 5.76 kB** (-30%), and the 3.6 MB legacy wallpaper images were eliminated.
- **LCP Protection on Home (`client/src/pages/Home/Home.jsx`):** Renders the pre-rendered studio poster `<img fetchPriority="high" />` immediately on first paint and mounts `<HeroStage3D>` via `requestIdleCallback` so WebGL initialization never delays Largest Contentful Paint.
- **Dynamic SSR SEO (`server/utils/seoInjector.js`):** Express intercepts HTML requests in production and injects route-specific `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph / Twitter tags, and JSON-LD (`WebSite`, `Product` + `Offer`, `BreadcrumbList`, `CollectionPage`), plus `<meta name="robots" content="noindex, nofollow">` on `/admin`, `/cart`, `/checkout`, `/login`, `/profile`, and true HTTP `404` on invalid `/product/:id`.
- **Render Hosting (`render.yaml`):** Single Render Web Service (`npm install --include=dev && npm run build` → `npm start`) preserves same-origin `HttpOnly` cookies, `/api/health` checks, SSR SEO injection, and immutable `.glb` caching alongside MongoDB Atlas.

---

## 7. High-Probability Technical Interview Questions & Grounded Answers

### Q1. Why did you keep a single Render Web Service instead of splitting React on a Static Site and Express on a Web Service?
**Answer:** Splitting them across two `.onrender.com` domains makes cookie authentication cross-site, forcing `SameSite=None` cookies that Safari/iOS increasingly blocks and requiring CORS preflights on every request. Serving the Vite `client/dist` build directly from Express (`server/app.js`) gives us same-origin `HttpOnly; SameSite=Lax` cookies, zero CORS preflight overhead, dynamic server-side SEO/JSON-LD injection on `/product/:id`, and true HTTP `404` status codes for missing products.

### Q2. What happens if a malicious user intercepts `POST /api/orders` in DevTools and changes `price` from ₹2,499 to ₹1 and `paymentStatus` to `"Paid"`?
**Answer:** Both manipulations are completely ignored. In `server/controllers/orderController.js` (`createOrder`), we extract only `{ productId, quantity }`, query canonical `Product` documents directly from MongoDB, recompute `subtotal`, 18% `gst`, `shippingCost` (free `>= ₹999`, else `₹49`), and `total` on the server, and set `paymentStatus: 'Paid'` **only** if `verifyRazorpaySignature()` validates the HMAC-SHA256 digest with `crypto.timingSafeEqual`. We also verify this exact attack in our automated backend test suite (`server/tests/api.test.js`).

### Q3. How do you prevent two shoppers from buying the last unit in stock at the exact same millisecond?
**Answer:** We avoid the classic read-then-write race condition (`if (prod.stock >= qty) prod.stock -= qty; prod.save()`). Instead, `createOrder` executes a single atomic MongoDB conditional update: `Product.findOneAndUpdate({ _id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } })`. If stock drops below `quantity` first, the query matches zero documents, throws `400 Insufficient stock`, and rolls back any prior line items in that order.

### Q4. Why did you exclude `@shadergradient/react` and `sculta` from runtime dependencies?
**Answer:** During our mandatory repository audit (`REPOSITORY_INTEGRATION.md`), we found `sculta` is licensed `GPL-3.0-or-later` and ships a 1.81 MiB WASM kernel — so we run it purely as an **offline build-time tool** (`scripts/generate-3d-assets.mjs`) to generate tiny static `.glb` assets. For `@shadergradient/react`, source inspection revealed ~500 KB+ dependencies, runtime external `.hdr` downloads that break strict CSP, and missing `prefers-reduced-motion` handling — so we implemented a lean 40-line GLSL `ShaderMaterial` in `HeroShaderBackdrop.jsx` instead.

### Q5. How do you stop 3D WebGL from ruining mobile performance or crashing older laptops?
**Answer:** Five layers: (1) Only **one** WebGL canvas exists at a time — product cards use lightweight CSS transforms, never per-card canvases; (2) `ProductViewer3D` is `React.lazy()` loaded only when the shopper clicks `"Interactive 3D View"`, and `HeroStage3D` defers mount behind an immediate `fetchPriority="high"` studio poster; (3) `dpr` is capped at `[1, 1.5]` and `IntersectionObserver` sets `frameloop="never"` when scrolled off-screen; (4) GPU geometries and materials are disposed on unmount; (5) `detectWebGLSupport()` + `WebGLErrorBoundary` automatically display the 2D poster fallback with zero page crash when WebGL is disabled.

### Q6. How did you get `npm audit` down from 11 vulnerabilities to 0?
**Answer:** We audited every transitive advisory: removed dead `cloudinary` + `multer-storage-cloudinary` files that pulled vulnerable legacy `cloudinary`/`multer` versions, upgraded `mongoose` to v9 (`mongodb` v7 driver fixing 3 critical advisories), `nodemailer` to v10, `vite` to v6, `react-router-dom` to v7.18+, and replaced `nodemon` (which pulled a vulnerable `minimatch`) with Node's native `node --watch server.js`. Running `npm audit` now reports `0 vulnerabilities`.

### Q7. How does your admin dashboard prevent unauthorized access if someone guesses `/admin` or calls `/api/admin/users` directly?
**Answer:** Frontend `AdminRoute.jsx` only handles UX redirection. Security is enforced on the server: `server/routes/adminRoutes.js` applies `router.use(protect, admin)` to every admin route. `protect` verifies the signed JWT cookie and reloads the live user from MongoDB (rejecting deleted or blocked accounts with `401`/`403`), and `admin` enforces `req.user.role === 'admin'`, returning `403 Forbidden` for any standard customer. We also block self-delete, self-demote, and self-block in `adminController.js`.

### Q8. What happens if a customer searches for `([a-z+]+$` or submits `{ email: { "$ne": null } }`?
**Answer:** For search queries, `escapeRegex()` (`server/middleware/securityMiddleware.js`) escapes all regex metacharacters before constructing `new RegExp(...)`, returning a safe `200` empty list instead of a `500` crash or ReDoS hang. For NoSQL operator injection, global `sanitizeInputs` recursively strips any object key beginning with `$`, containing `.`, or matching prototype-pollution keys (`__proto__`, `constructor`, `prototype`) before route validators even run.
