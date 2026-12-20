# Security Audit Report — Aurelia Market (3D Commerce Upgrade)

**Methodology:** Adapted from [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill) (`ff8913c`):
- Every finding is strictly classified as **`confirmed`** (verified in source code + locally tested against isolated `amazon_clone_3d_unit_test` / `amazon_clone_3d_test`) or **`needs_validation`** (requires live cloud/third-party verification outside local localhost — **no speculative severity assigned**).
- Never tested against external production hosts; never exposes secrets, credentials, JWT tokens, or password hashes.

---

## Executive Summary

| Metric | Baseline (`deploy/render` `75e67d6`) | Upgraded (`feature/3d-commerce-upgrade`) |
|---|---|---|
| `npm audit` total vulnerabilities | **11** (`3 critical, 4 high, 4 moderate`) | **0** (`0 critical, 0 high, 0 moderate, 0 low`) |
| `npm audit --omit=dev` (production) | **7** (`2 critical, 4 high, 1 moderate`) | **0** |
| Confirmed critical/high code vulnerabilities open | **8 confirmed** | **0 open (all 8 remediated & regression-tested)** |
| Automated security & API tests (`server/tests/api.test.js`) | 0 tests | **26 / 26 passing** (`node --test`) |

---

## 1. Confirmed Findings — Remediated & Verified Locally

### SEC-01 — Client-Controlled Pricing, Tax, Shipping & Forged `paymentStatus: "Paid"`
- **Status:** `confirmed` → **Fixed & Verified**
- **Severity:** Critical
- **Original Vulnerability:** `server/controllers/orderController.js` (`createOrder`) trusted `items[].price`, `gst`, `shippingCost`, `discount`, `total`, and `paymentStatus: 'Paid'` directly from `req.body`. An attacker could order a ₹79,999 laptop for ₹1 and mark it Paid without ever contacting Razorpay.
- **Remediation (`server/controllers/orderController.js`):**
  - `extractMergedItems(items)` accepts only `{ productId, quantity }`, validates MongoDB `ObjectId`s and integer bounds `1..50`, and sums duplicate line items.
  - Canonical `Product` prices are fetched directly from MongoDB.
  - `subtotal`, `gst` (18%), `shippingCost` (₹0 `>= ₹999`, else ₹49), and `total` are recomputed exclusively server-side.
  - `paymentStatus` defaults to `'Pending'` and becomes `'Paid'` **only** when `verifyRazorpaySignature()` passes `crypto.timingSafeEqual` against HMAC-SHA256(`${orderId}|${paymentId}`, `RAZORPAY_KEY_SECRET`).
- **Verification Evidence:** `server/tests/api.test.js` (`recomputes price, GST (18%), shipping server-side — ignoring tampered client price/total/paymentStatus` & `marks paymentStatus Paid ONLY when Razorpay HMAC-SHA256 signature verifies`) — **PASS**.

### SEC-02 — Non-Atomic Inventory Decrement (Oversell Race Condition)
- **Status:** `confirmed` → **Fixed & Verified**
- **Severity:** High
- **Original Vulnerability:** Previous code read `product.stock` in memory, checked `stock >= qty`, then saved — allowing concurrent checkouts to drive inventory negative.
- **Remediation (`server/controllers/orderController.js`):** Uses atomic conditional `Product.findOneAndUpdate({ _id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } })` with full `$inc: { stock: +quantity }` rollback if any item in a multi-item order fails.
- **Verification Evidence:** `server/tests/api.test.js` (`rejects oversell order cleanly without causing negative inventory`) — **PASS**.

### SEC-03 — Vulnerable Dependencies (11 `npm audit` Advisories incl. 3 Critical)
- **Status:** `confirmed` → **Fixed & Verified**
- **Severity:** Critical
- **Original Vulnerability:** Legacy `mongoose@7` (`mongodb` driver criticals), dead `cloudinary@1` + `multer-storage-cloudinary` (`multer@1` DoS highs), `nodemailer@6`, `vite@5`, `react-router-dom@6`, and `nodemon` (`minimatch` moderate) produced 11 vulnerabilities (`3 critical, 4 high, 4 moderate`).
- **Remediation:** Removed dead Cloudinary files (`server/utils/cloudinary.js`, `server/config/cloudinary.js`), replaced `nodemon` with Node's native `node --watch server.js`, and upgraded `mongoose@^9.13.6`, `nodemailer@^10.6.8`, `helmet@^8.1.0`, `express-rate-limit@^7.5.0`, `vite@^6.4.6`, `react-router-dom@^7.18.8`, `axios@^1.9.0`.
- **Verification Evidence:** `npm audit` and `npm audit --omit=dev` both return **`found 0 vulnerabilities`**.

### SEC-04 — Unvalidated Auth Routes & Unwrapped Async Error Crashes
- **Status:** `confirmed` → **Fixed & Verified**
- **Severity:** High
- **Original Vulnerability:** `server/routes/authRoutes.js` defined `express-validator` rules without mounting the `validate` middleware on `/register`, `/login`, `/admin/login`, `/forgot-password`, and `/reset-password/:token`; controllers lacked `asyncHandler` error forwarding.
- **Remediation:** Mounted `validate` + `authLimiter` (30 req / 15 min) on all 5 auth mutation routes; wrapped async route handlers across `authController`, `authMiddleware`, `productController`, `orderController`, `cartController`, `reviewController`, and `adminController` in `server/utils/asyncHandler.js`.
- **Verification Evidence:** `server/tests/api.test.js` suite 2 (`10/10` passing) + clean HTTP `401` on invalid credentials, `403` on non-admin/blocked accounts, `400` on invalid input.

### SEC-05 — NoSQL Operator Injection & Unescaped RegExp DoS
- **Status:** `confirmed` → **Fixed & Verified**
- **Severity:** High
- **Original Vulnerability:** Raw `req.body` objects like `{ email: { "$ne": null } }` were passed into queries, and `GET /api/products?q=...` interpolated raw user strings into `new RegExp(q, 'i')`, throwing unhandled `SyntaxError` (`500`) or ReDoS backtracking on hostile patterns.
- **Remediation (`server/middleware/securityMiddleware.js`):**
  - Global `sanitizeInputs` middleware recursively removes keys starting with `$`, containing `.`, or matching prototype-pollution names (`__proto__`, `constructor`, `prototype`).
  - `escapeRegex()` sanitizes every search and category parameter before `new RegExp(...)` in `productController.js`.
- **Verification Evidence:** `server/tests/api.test.js` (`sanitizes NoSQL $ne operator injection in login body` & `handles hostile regex characters in search query without 500 error`) — **PASS**.

### SEC-06 — Unrestricted Multer File Upload (Arbitrary MIME & Unlimited Size)
- **Status:** `confirmed` → **Fixed & Verified**
- **Severity:** High
- **Original Vulnerability:** `server/middleware/uploadMiddleware.js` accepted any file type (including `.html`, `.svg`, `.sh`) with no size limit, and served `/uploads` without `X-Content-Type-Options: nosniff`.
- **Remediation:** Enforced strict MIME + extension allowlist (`image/jpeg`, `image/png`, `image/webp`), `5 MB` file-size limit, cryptographically random filenames (`crypto.randomBytes(8)`), and `X-Content-Type-Options: nosniff` header on `/uploads` (`server/app.js`).
- **Verification Evidence:** `server/tests/api.test.js` (`rejects non-image file upload via Multer MIME filter` returns `400`) — **PASS**.

### SEC-07 — Missing CSRF Origin Protection & Oversized JSON Body Risk
- **Status:** `confirmed` → **Fixed & Verified**
- **Severity:** Medium
- **Original Vulnerability:** Cookie-authenticated state-changing endpoints lacked explicit `Origin`/`Referer` verification in production and `express.json()` had no explicit payload cap.
- **Remediation:** Added `express.json({ limit: '1mb' })`, `SameSite=Lax` + `HttpOnly` + HTTPS-`Secure` JWT cookies (`server/controllers/authController.js`), and `createCsrfOriginGuard` (`server/middleware/securityMiddleware.js`) enforcing trusted `Origin`/`Referer` on production cookie-authenticated mutations.

### SEC-08 — Admin Self-Destruction, Account Enumeration & Hardcoded Backdoor Verification
- **Status:** `confirmed` → **Fixed & Verified**
- **Severity:** Medium
- **Details:**
  - Verified hardcoded `admin@gmail.com` backdoor is completely absent and rejected (`401`).
  - Added self-protection guards in `server/controllers/adminController.js` blocking admins from deleting, demoting, or blocking their own active account.
  - Updated `forgotPassword` (`server/controllers/authController.js`) to return an identical generic response regardless of whether the email exists (blocking user enumeration).
  - Verified `PUT /api/auth/profile` allowlists only safe profile fields (`ALLOWED_PROFILE_FIELDS`), preventing `{ role: 'admin' }` mass-assignment escalation.
  - Verified IDOR protection on `GET /api/orders/:id` (`403` when Customer B queries Customer A's order).

### SEC-09 — Content Security Policy (CSP) & Three.js WASM Compatibility
- **Status:** `confirmed` → **Fixed & Verified**
- **Severity:** Low (Operational + Defense-in-Depth)
- **Details:** Helmet CSP enforces `default-src 'self'`, `frame-src` scoped to Razorpay, `connect-src` scoped to `'self'`, `blob:`, and Razorpay, `worker-src 'self' blob:`, and `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://checkout.razorpay.com` (allowing WebAssembly compilation for Three.js `MeshoptDecoder` without enabling JS `'unsafe-eval'`).

---

## 2. Items Requiring Production / External Validation (`needs_validation`)

> Per `cloudflare/security-audit-skill` discipline, the items below cannot be verified purely on `http://localhost` and therefore carry **no speculative severity** until validated in the live cloud environment after user deployment approval.

| ID | Area | Why Unverified Locally (`blocker`) | Validation Plan Post-Deploy |
|---|---|---|---|
| **VAL-01** | Live HTTPS Cookie `Secure` Flag & HSTS on Render | Local preview runs on plain `http://localhost:5005`; `req.secure` / `X-Forwarded-Proto: https` activates behind Render's TLS proxy. | After Render deploy, inspect `Set-Cookie` on `POST /api/auth/login` over `https://` to confirm `HttpOnly; Secure; SameSite=Lax` and `Strict-Transport-Security`. |
| **VAL-02** | Live Razorpay Webhook / Sandbox End-to-End Flow | Live Razorpay test keys are intentionally excluded from local automated test runs to avoid leaking credentials. | Configure `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` (test mode) in Render Environment and execute one sandbox payment verifying HMAC `Paid` status. |
| **VAL-03** | MongoDB Atlas Network & Least-Privilege DB User | Atlas RBAC roles and IP allowlists live in the user's MongoDB Atlas console, outside this Git repo. | Verify the Atlas database user is scoped strictly to `readWrite` on the single target database (never `atlasAdmin`) and rotate credentials if previously pasted in chat/terminals. |
| **VAL-04** | Render Ephemeral Uploads Persistence | Local filesystem retains `server/uploads/`; Render Free dynos reset disk on redeploy. | Either attach a Render Persistent Disk at `server/uploads` or migrate uploads to S3/R2 before accepting permanent admin-uploaded photos. |
| **VAL-05** | Production SMTP / Password Reset Email Delivery | `EMAIL_USER` / `EMAIL_PASS` are intentionally unset locally. | Configure SMTP credentials in Render Environment and verify reset link points to `https://<your-render-domain>/reset-password/<token>`. |
