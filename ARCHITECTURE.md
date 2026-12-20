# System Architecture (`ARCHITECTURE.md`)

> **Application:** Aurelia Market (`NikhilTANWAR0202/Amazon_clone` — `feature/3d-commerce-upgrade`)  
> **Stack:** MongoDB Atlas + Mongoose 8 · Express 4 (Node.js ESM) · React 19 + Vite 6 + React Router 7 · Three.js + React Three Fiber 9 + Drei 10

---

## 1. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Browser Client (React 19 SPA + Lazy 3D Chunk)"]
        UI["Pages & Components\n(Home, Products, PDP, Cart, Checkout, Admin)"]
        Ctx["Context Providers\n(Auth -> Product -> Cart -> Wishlist)"]
        SEOClient["useSeo Hook\n(Dynamic Title, Meta, JSON-LD)"]
        ThreeChunk["Lazy 3D Chunk (Code-Split)\nProductViewer3D + HeroStage3D\n(R3F v9, Three.js, Custom ShaderMaterial)"]
        Axios["Axios Client (/api, withCredentials: true)"]
        UI --> Ctx
        UI --> SEOClient
        UI -. "Loaded on demand\n(WebGLErrorBoundary + Suspense)" .-> ThreeChunk
        Ctx --> Axios
    end

    subgraph Server["Render Single Web Service (Node.js + Express 4)"]
        Sec["Security Middleware\n(trust proxy, Helmet CSP, /api CORS,\nCSRF Origin guard, rate-limit, NoSQL sanitizer)"]
        API["REST API Routers\n(/api/auth, /products, /cart, /orders,\n/reviews, /payment, /admin, /health)"]
        SEOSrv["SSR SEO Layer\n(GET /robots.txt, /sitemap.xml,\nDynamic HTML Meta + JSON-LD Injection)"]
        Static["Static Assets\n(client/dist + /models/*.glb + /uploads)"]
        Sec --> API
        SEOSrv --> Static
    end

    subgraph Data["Data & Offline Asset Pipeline"]
        Mongo[("MongoDB Atlas\nusers · products · carts\norders · reviews")]
        Sculta["Offline Authoring Only\nSculta WASM CLI (GPLv3)\n-> Static .glb files"]
        Razorpay["Razorpay API\n(Optional Sandbox / Test Mode)"]
    end

    Axios -->|"HTTPS JSON + httpOnly JWT Cookie"| Sec
    Client -->|"GET /models/*.glb"| Static
    API -->|"Mongoose ODM\n(Atomic Stock + Server Price Calc)"| Mongo
    API -. "HMAC-SHA256 Verified\n(Optional Test Mode)" .-> Razorpay
    Sculta -. "Build-time static output only\n(NOT bundled in app)" .-> Static
```

---

## 2. Authentication, RBAC & Order Integrity Request Flow

```mermaid
sequenceDiagram
    actor Shopper
    participant React as React SPA (Axios)
    participant MW as Express Middleware (Helmet/CORS/CSRF/protect)
    participant Ctrl as orderController.createOrder
    participant DB as MongoDB (products, orders, carts)

    Shopper->>React: Clicks "Place your order"
    React->>MW: POST /api/orders (items: [{productId, quantity}], address, paymentMethod) + httpOnly JWT Cookie
    MW->>MW: Verify Origin (CSRF), verify JWT signature/exp, check !user.blocked
    MW->>Ctrl: req.user attached
    Ctrl->>DB: Fetch canonical Product docs by _id (ignore client price/total/paymentStatus!)
    Ctrl->>Ctrl: Merge duplicate productIds, recompute subtotal, GST (18%), shipping, total server-side
    loop For each line item (atomic conditional decrement)
        Ctrl->>DB: Product.findOneAndUpdate({_id, stock: {$gte: qty}}, {$inc: {stock: -qty}})
        alt Stock insufficient
            Ctrl->>DB: Rollback previously decremented items ($inc: +qty)
            Ctrl-->>React: 400 Insufficient stock
        end
    end
    Ctrl->>DB: Order.create({...serverComputedTotals, paymentStatus: verifiedOrPending})
    Ctrl->>DB: Clear user Cart
    Ctrl-->>React: 201 Created { order }
    React-->>Shopper: Order confirmation + real order code
```

---

## 3. Code-Splitting & 3D Performance Architecture

- **Main Entry Chunk (`index-*.js`):** Core storefront shell, routing, contexts, and lightweight CSS cards — **zero Three.js bytes** on routes that don't load 3D.
- **Route-Level Lazy Chunks (`React.lazy`):** Admin pages (`Dashboard`, `AdminProducts`, `AdminOrders`, `AdminUsers`, `AddProduct`, `EditProduct`), Checkout, Cart, Orders, Profile, Auth, and Static pages load on demand.
- **Isolated 3D Chunk (`three-viewer-*.js`):** `three`, `@react-three/fiber`, `@react-three/drei`, `ProductViewer3D`, and `HeroStage3D` load asynchronously behind `<Suspense>` and `<WebGLErrorBoundary>`.
- **Single-Canvas Rule:** At most **one** active WebGL `<Canvas>` is mounted at a time (either the homepage hero or the PDP 3D viewer when toggled open). Product grid cards never instantiate WebGL contexts.
- **Asset Serving:** Offline-generated static `.glb` models live in `client/public/models/` (bundled cleanly into `client/dist/models/` by Vite) and are served by Express with `Cache-Control: public, max-age=31536000, immutable` and `Content-Type: model/gltf-binary`.

---

## 4. Database Schema Design (5 MongoDB Collections)

1. **`users`:** Profile info, `email` (unique, lowercased), `password` (`bcryptjs` cost 12), `role` (`'user' | 'admin'`), `blocked`, `addresses[]`, `payments[]`, verification/reset token fields.
2. **`products`:** `name`/`title`, `brand`, `category`, `price`, `oldPrice`/`originalPrice`, `discountPercentage`, `stock`, `description`, `specifications[]` (optional), `image`/`images[]`/`thumbnail`, `rating`, `averageRating`, `numReviews`, `featured`/`isFeatured`, plus **backward-compatible optional `model3d` object**:
   ```json
   {
     "modelUrl": "/models/headphones.glb",
     "posterUrl": "/models/posters/headphones.png",
     "label": "Interactive 3D Concept Model",
     "variants": [
       { "name": "Obsidian Matte", "color": "#1e2430", "metalness": 0.45, "roughness": 0.35 }
     ],
     "cameraPosition": [0, 0.35, 3.2],
     "scale": 1.0
   }
   ```
   *(All existing products without `model3d` continue rendering their standard image gallery automatically.)*
3. **`carts`:** One document per `user` (`ObjectId` ref), `items[]` referencing `Product` + quantity.
4. **`orders`:** Server-computed `items[]`, `subtotal`, `shippingCost`, `gst`, `discount`, `total`, `address`, `paymentMethod`, `paymentStatus`, `status`, `statusTimeline[]`, `returnStatus`, unique `orderId`.
5. **`reviews`:** `product` + `user` compound unique index, `rating` (`1..5`), `comment`, `createdAt` (used to compute both all-time and last-30-days real review metrics).

---

## 5. Single Web Service on Render (Why Not Split?)

- Express serves both `client/dist` (with dynamic SSR SEO metadata/JSON-LD injection) and `/api/*` from **one HTTPS origin**.
- Same-origin serving keeps `httpOnly; secure; sameSite: 'lax'` JWT cookies working across Chrome, Safari, Firefox, and mobile without third-party cookie rejection.
- Eliminates cross-origin preflight latency and simplifies deployment to a single `render.yaml` Web Service backed by MongoDB Atlas.
