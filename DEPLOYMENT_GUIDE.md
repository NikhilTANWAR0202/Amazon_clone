# Render Deployment Guide — Aurelia Market (3D Commerce Upgrade)

> **Important:** This upgrade lives on branch `feature/3d-commerce-upgrade`. Do **not** deploy to production or merge into `main` / `deploy/render` until you have reviewed and approved the local preview.

---

## 1. Architecture Decision: Single Render Web Service vs Split Static Site + API

| Architecture Option | How It Works | Pros | Cons | Verdict |
|---|---|---|---|---|
| **Single Render Web Service** (Recommended & Implemented) | One Node.js Web Service runs `npm install --include=dev && npm run build` (Vite builds `client/dist`) and `npm start` (`server/server.js`). Express serves `/api/*`, `/models/*`, `/uploads/*`, `/robots.txt`, `/sitemap.xml`, AND dynamically injects SEO meta + JSON-LD into `client/dist/index.html` on every HTML route. | 1. **Same-origin `HttpOnly` `SameSite=Lax` cookies** work natively across Chrome, Safari, and mobile browsers (no third-party cookie blocking).<br>2. **Zero CORS preflight latency** for storefront API calls.<br>3. **Server-side dynamic SEO injection** (`server/utils/seoInjector.js`) works on `/product/:id` and returns true HTTP `404` on nonexistent products.<br>4. One free Render service + MongoDB Atlas M0 free tier. | Cold start (~20–40s) after 15 minutes of inactivity on Render Free plan. | **Selected** |
| Split Static Site + API Web Service | React static files on Render Static Site (`*.onrender.com`); Express API on a separate Web Service. | Instant static edge cache for HTML/JS. | Breaks `SameSite=Lax` cookie auth across different `.onrender.com` subdomains (requires `SameSite=None` which Safari ITP blocks), loses Express SSR meta/JSON-LD injection, and complicates CORS. | Not recommended for this app |

---

## 2. Exact Render Web Service Configuration

Defined in `render.yaml` (`services[0]`):

| Setting | Exact Value | Why |
|---|---|---|
| **Service Type** | Web Service | Runs Express API + SSR SEO + static `client/dist` + `.glb` models |
| **Branch** | `feature/3d-commerce-upgrade` (or `deploy/render` after approved merge) | Keeps `main` untouched until approved |
| **Runtime** | Node (`>= 20.19` / Render default Node 24) | Full compatibility with Mongoose 9, Vite 6, React 19, and `node --test` |
| **Build Command** | `npm install --include=dev && npm run build` | `--include=dev` is required because Render sets `NODE_ENV=production` during build; without it, `vite` (a devDependency) is skipped |
| **Start Command** | `npm start` | Executes `npm run start --workspace server` → `node server.js` |
| **Health Check Path** | `/api/health` | Returns `200 OK` JSON `{ status: "ok", env, timestamp }` |

---

## 3. Environment Variables (Zero Secrets Committed)

Configure these in **Render Dashboard → Environment** (or your Render Environment Group — never commit real values to Git):

| Key | Required | Example / Format | Notes |
|---|---|---|---|
| `NODE_ENV` | Yes | `production` | Enables SSR SEO injection, strict CSP, and production error hiding |
| `MONGO_URI` | Yes | `mongodb+srv://<db_user>:<url_encoded_password>@<cluster>.mongodb.net/<db_name>?retryWrites=true&w=majority` | Must include explicit database name (e.g. `/amazon_clone_demo`) |
| `JWT_SECRET` | Yes | 64-char random hex (`openssl rand -hex 32`) | Used to sign/verify JWT cookies (`server/utils/tokenUtil.js`) |
| `JWT_EXPIRES_IN` | Optional | `7d` | Defaults to `7d` |
| `CLIENT_URL` | Yes | `https://your-service.onrender.com` | Canonical origin for SEO tags, sitemap, CORS, and password reset links (Render also sets `RENDER_EXTERNAL_URL` automatically) |
| `RAZORPAY_KEY_ID` | Optional | `rzp_test_...` | Leave unset or test key for sandbox mode |
| `RAZORPAY_KEY_SECRET` | Optional | `<test secret>` | Required only if enabling live Razorpay HMAC verification |
| `EMAIL_USER` / `EMAIL_PASS` | Optional | SMTP credentials | Optional; app logs warning and continues cleanly if omitted |

> **Seed-time only variables (never store permanently in Render unless needed):** `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `HR_ADMIN_EMAIL`, `HR_ADMIN_PASSWORD`, `HR_ADMIN_NAME` are read only by `server/seed.js` when seeding products & admin accounts.

---

## 4. Production Verification Checklist (Built Into `server/app.js`)

- **HTTPS & Secure Cookies:** `app.set('trust proxy', 1)` trusts Render's TLS-terminating reverse proxy (`X-Forwarded-Proto: https`). `cookieOptions(req)` in `server/controllers/authController.js` automatically sets `HttpOnly`, `SameSite=Lax`, and `Secure=true` on HTTPS requests while still allowing plain `http://localhost` local testing.
- **CORS & CSRF Origin Guard:** `/api/*` CORS validates `CLIENT_URL`, `RENDER_EXTERNAL_URL`, and same-origin `Host` (`server/app.js`). State-changing `/api/*` requests (`POST`/`PUT`/`PATCH`/`DELETE`) also pass through `createCsrfOriginGuard` (`server/middleware/securityMiddleware.js`).
- **Static 3D Asset Serving & Caching:**
  - `server/app.js` serves `/models/*` from `client/dist/models` (or `client/public/models` in dev) with explicit `Content-Type: model/gltf-binary` for `.glb`, `X-Content-Type-Options: nosniff`, and `Cache-Control: public, max-age=31536000, immutable`.
  - All 5 Sculta concept `.glb` models total **524 KB** combined (`30.6 KB – 277.1 KB` each), keeping deployment size tiny and downloads fast.
- **Client-Side Routing + SSR SEO:**
  - Static hashed assets under `/assets/*` are served by `express.static(..., { maxAge: '1y', immutable: true })`.
  - All non-API GET routes run through `injectSeoIntoHtml()` (`server/utils/seoInjector.js`) so crawlers receive route-specific `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph tags, JSON-LD structured data, `<meta name="robots" content="noindex, nofollow">` on private routes, and real HTTP `404` on invalid `/product/:id` URLs.
- **Uploaded Product Images (`/uploads`):**
  - Note: Render Free Web Services use an **ephemeral filesystem**. Local files uploaded via Multer to `server/uploads/` persist across requests while the instance is awake, but reset on redeploy/restart. For long-term user-uploaded media persistence in production, attach a Render Persistent Disk mounted at `/opt/render/project/src/server/uploads` or object storage (Cloudflare R2 / AWS S3). Built-in catalog images and `/models/*.glb` are tracked in Git and always persist.
- **Production Error Handling:** `server/middleware/errorMiddleware.js` hides stack traces when `NODE_ENV=production` and maps `CastError`, `ValidationError`, Multer `LIMIT_FILE_SIZE`, and CORS rejections to clean JSON status codes.

---

## 5. Step-by-Step Deployment Procedure (Only After Local Preview Approval)

1. **Merge or point Render branch:**
   - Either point your Render service branch to `feature/3d-commerce-upgrade`, or merge `feature/3d-commerce-upgrade` into `deploy/render` after you approve the local preview.
2. **Verify MongoDB Atlas Network Access & Database User:**
   - Ensure Atlas IP access allows Render (`0.0.0.0/0` for Render dynamic outbound IPs) and your `MONGO_URI` points to your target database (e.g., `/amazon_clone_demo`).
3. **Seed 3D model metadata onto existing Atlas products (non-destructive):**
   - Run `server/seed.js` once against Atlas; it preserves existing product edits and backfills `model3d` metadata only on matching electronics/audio/watch/laptop/speaker/phone items without duplicating records.
4. **Verify live deployment endpoints:**
   - `GET /api/health` → `200 {"status":"ok",...}`
   - `GET /robots.txt` → `200` (disallows `/admin`, `/cart`, `/checkout`)
   - `GET /sitemap.xml` → `200` (canonical `https://...` product URLs)
   - `GET /models/headphones.glb` → `200`, `Content-Type: model/gltf-binary`
   - `GET /product/000000000000000000000000` → `404`
   - Test Customer checkout + Admin login on live HTTPS URL.
