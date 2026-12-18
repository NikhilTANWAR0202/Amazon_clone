// ============================================================================
// EDIT ONLY THIS CONFIG AFTER DEPLOYING TO RENDER
// ============================================================================
const CONFIG = {
  authorName: "Nikhil Tanwar",
  liveAppUrl: "",       // Example: "https://amazon-clone-nikhil.onrender.com"
  adminLoginUrl: "",    // Leave blank to auto-append "/admin/login" to liveAppUrl
  githubUrl: "https://github.com/NikhilTANWAR0202/Amazon_clone",
  videoUrl: "",         // Optional: unlisted YouTube, Loom, or Google Drive link
  localVideoFile: "",   // Optional: e.g. "./amazon-clone-walkthrough.mp4" (used in local HR copy)
  contactEmail: "",     // Optional: e.g. "you@example.com"
  linkedinUrl: ""       // Optional: e.g. "https://linkedin.com/in/your-handle"
};

const FLOWS = [
  {
    id: "register",
    label: "1. Sign Up / Login",
    method: "POST",
    endpoint: "/api/auth/register  (or /api/auth/login)",
    plain: "A visitor creates an account or signs in. Their real password is scrambled one-way so nobody — not even the database owner — can read it.",
    steps: [
      { title: "React Form", text: "Collects first name, last name, email, and password from the browser." },
      { title: "Axios Request", text: "Sends JSON over HTTPS with withCredentials: true so cookies work." },
      { title: "Middleware", text: "Helmet, CORS, rate limiter, and JSON body parser run before the controller." },
      { title: "bcrypt + JWT", text: "Hashes password (cost 12), checks duplicates, assigns role: 'user', signs a 7-day JWT." },
      { title: "MongoDB Atlas", text: "Saves document in users collection and returns an httpOnly cookie (201 Created)." }
    ]
  },
  {
    id: "browse",
    label: "2. Browse Products",
    method: "GET",
    endpoint: "/api/products",
    plain: "Opening the storefront loads the product catalog from MongoDB and displays cards with titles, prices, and ratings.",
    steps: [
      { title: "React Context", text: "ProductContext triggers a load when the app mounts or a visitor searches." },
      { title: "Axios Request", text: "Sends GET /api/products (plus optional pagination or search query)." },
      { title: "Middleware", text: "Public read route — no login required; security headers & rate limits still apply." },
      { title: "Product Controller", text: "Queries Mongoose Product model and prepares the JSON product list." },
      { title: "MongoDB Atlas", text: "Reads matching documents from products collection and responds with 200 OK." }
    ]
  },
  {
    id: "cart",
    label: "3. Add to Cart",
    method: "POST",
    endpoint: "/api/cart/add  (qty: PUT /api/cart/:productId)",
    plain: "Clicking Add to Cart attaches the chosen item and quantity to the signed-in shopper's saved cart.",
    steps: [
      { title: "Button Click", text: "Product card or details page sends productId and quantity to CartContext." },
      { title: "Axios Request", text: "Posts JSON to /api/cart/add; the browser automatically includes the JWT cookie." },
      { title: "protect Guard", text: "authMiddleware verifies the JWT signature, expiry, and confirms user is not blocked." },
      { title: "Cart Controller", text: "Finds or creates the user's cart and inserts or increments the item quantity." },
      { title: "MongoDB Atlas", text: "Updates carts collection linked to the user's ObjectId; React updates cart badge." }
    ]
  },
  {
    id: "order",
    label: "4. Place Order",
    method: "POST",
    endpoint: "/api/orders",
    plain: "Completing checkout records a permanent order document and reduces available product stock.",
    steps: [
      { title: "Checkout Page", text: "Reviews shipping details, cart items, and payment option (Razorpay test mode available)." },
      { title: "Axios Request", text: "Sends authenticated POST /api/orders with the order payload." },
      { title: "protect Guard", text: "Confirms the shopper is logged in (401 Unauthorized if missing/expired)." },
      { title: "Order Controller", text: "Generates an order code, saves the order, and decrements product stock counts." },
      { title: "MongoDB Atlas", text: "Writes to orders and updates products; returns 201 Created and shows confirmation." }
    ]
  },
  {
    id: "admin",
    label: "5. Admin Updates Order",
    method: "PATCH",
    endpoint: "/api/orders/:id/status",
    plain: "An administrator changes an order's status (for example, to Shipped). Regular customers are blocked on the server.",
    steps: [
      { title: "Admin Orders UI", text: "Admin picks a new status from the dropdown inside /admin/orders." },
      { title: "Axios Request", text: "Sends PATCH /api/orders/:id/status along with the admin's JWT cookie." },
      { title: "protect + requireAdmin", text: "Verifies JWT AND checks user.role === 'admin' (customers get 403 Forbidden)." },
      { title: "Order Controller", text: "Updates the order status field in MongoDB and returns the updated document." },
      { title: "MongoDB Atlas", text: "Persists change in orders collection; immediately visible to the storefront and admin." }
    ]
  }
];

const DB_COLLECTIONS = [
  { name: "users", desc: "Customer & admin profiles, salted bcrypt password hash, role ('user' | 'admin'), blocked flag, saved addresses.", key: "Unique email · ObjectId _id" },
  { name: "products", desc: "Title, brand, category, description, price, oldPrice, stock count, rating, and image URLs.", key: "ObjectId _id" },
  { name: "carts", desc: "One shopping cart per signed-in user containing referenced product items and quantities.", key: "Refs users._id & products._id" },
  { name: "orders", desc: "Order number, buyer reference, ordered line items, shipping address, payment status, and order status.", key: "Refs users._id" },
  { name: "reviews", desc: "Customer star ratings and written comments attached to a product.", key: "Compound unique (product, user)" }
];

const TECH_GROUPS = [
  {
    title: "Frontend (Browser UI)",
    items: [
      ["React 19", "Component-based UI with hooks and fast re-renders"],
      ["Vite 5", "Instant dev server and optimized production bundle"],
      ["React Router v6", "Client-side routing with ProtectedRoute & AdminRoute"],
      ["Axios", "HTTP client with withCredentials & Bearer interceptor"],
      ["Context API", "Shared state for Auth, Products, Cart, and Wishlist"],
      ["CSS Modules + Framer Motion", "Scoped component styles and smooth UI transitions"]
    ]
  },
  {
    title: "Backend (REST API Server)",
    items: [
      ["Node.js (ES Modules)", "JavaScript runtime shared with the frontend"],
      ["Express.js 4", "Routing, middleware pipeline, and static asset serving"],
      ["REST + JSON", "Clean resource endpoints with standard HTTP status codes"],
      ["Multer", "Multipart/form-data handling for product image uploads"],
      ["Razorpay SDK", "Test-mode payment order creation & HMAC verification"],
      ["Nodemailer", "Optional SMTP helper for verification & reset emails"]
    ]
  },
  {
    title: "Security & Authentication",
    items: [
      ["bcryptjs", "One-way salted password hashing (cost factor 12)"],
      ["jsonwebtoken (JWT)", "Signed stateless auth tokens (7-day default expiry)"],
      ["cookie-parser + httpOnly", "Stores JWT out of reach of client-side scripts"],
      ["Helmet", "HTTP security headers + configured Content-Security-Policy"],
      ["CORS + express-rate-limit", "Origin restriction and /api request throttling"],
      ["express-validator", "Request field validation rules"]
    ]
  },
  {
    title: "Database & Hosting",
    items: [
      ["MongoDB Atlas", "Managed cloud NoSQL document database (M0 free tier)"],
      ["Mongoose 7", "Schema modeling, validation, and references"],
      ["Render Web Service", "Single HTTPS origin serving React dist + Express /api"],
      ["Render Static Site", "Hosts this lightweight showcase & architecture page"],
      ["dotenv / Env Vars", "All secrets and admin seed credentials outside code"],
      ["Git & GitHub", "Version control with clean deploy/render branch workflow"]
    ]
  }
];

const METHODS = [
  { tag: "Architecture", title: "Layered MVC-Style Backend", text: "Code is separated into routes (URLs), middleware (security & auth), controllers (logic), models (Mongoose schemas), and utils (JWT/email helpers) so every layer stays easy to debug and extend." },
  { tag: "Passwords", title: "Salted One-Way Hashing", text: "Passwords are never stored or logged in plain text. bcryptjs adds a random per-user salt and runs 2^12 hashing rounds; login checks equality with bcrypt.compare." },
  { tag: "Sessions", title: "Stateless JWT in httpOnly Cookies", text: "After verifying credentials, the server signs a token holding { id, role } with JWT_SECRET and attaches it as an httpOnly cookie (secure: true in production, sameSite: 'lax')." },
  { tag: "Authorization", title: "Server-Enforced RBAC", text: "Admin pages are not merely hidden in React. Every protected admin endpoint passes through protect + requireAdmin middleware on Express, returning 401/403 to unauthorized callers." },
  { tag: "Deployment", title: "Same-Origin Production Serving", text: "With NODE_ENV=production, Express serves the compiled client/dist bundle alongside /api on one Render HTTPS domain — avoiding cross-site third-party cookie blocking in modern browsers." },
  { tag: "Hygiene", title: "Allow-Listed Updates & Safe Defaults", text: "Profile updates accept only explicit user-editable fields (preventing role elevation), public signups always assign role: 'user', Razorpay initializes lazily, and secrets stay strictly in environment variables." }
];

const SHOTS = [
  { src: "./images/homepage_customer.png", group: "customer", title: "Customer Homepage & Navigation", caption: "Storefront header, search bar, category navigation, and hero banner." },
  { src: "./images/homepage_products.png", group: "customer", title: "Product Catalog Grid", caption: "Seeded products loaded from MongoDB Atlas via GET /api/products." },
  { src: "./images/cart_page.png", group: "customer", title: "Shopping Cart", caption: "Live quantity updates, subtotal calculation, and proceed-to-checkout flow." },
  { src: "./images/admin_login.png", group: "admin", title: "Dedicated Admin Login", caption: "Role-gated entry point at /admin/login that blocks regular customer accounts (403)." },
  { src: "./images/admin_dashboard.png", group: "admin", title: "Admin Dashboard KPIs", caption: "High-level store overview showing totals for products, orders, and users." },
  { src: "./images/admin_products.png", group: "admin", title: "Admin Product Management", caption: "Catalog table with add, edit, and delete controls for store inventory." },
  { src: "./images/admin_orders.png", group: "admin", title: "Admin Order Management", caption: "Inspect customer orders and update status directly via PATCH /api/orders/:id/status." },
  { src: "./images/admin_users.png", group: "admin", title: "Admin User Management", caption: "View registered customer and administrator accounts from the users collection." }
];

const CHAPTERS = [
  ["0:00", "Intro — Amazon Clone (MERN) overview"],
  ["0:04", "Client View — Storefront homepage & hero"],
  ["0:07", "Client View — Product catalog grid"],
  ["0:16", "Client View — Product details & refresh check"],
  ["0:25", "Client View — Customer signup (POST /api/auth/register)"],
  ["0:31", "Client View — Shopping cart & live quantities"],
  ["0:40", "Client View — Checkout & placing an order"],
  ["0:49", "Part 2 — Admin Dashboard intro"],
  ["0:52", "Admin View — Role-protected admin login"],
  ["0:58", "Admin View — Dashboard KPIs & stats"],
  ["1:05", "Admin View — Products & adding a new item"],
  ["1:19", "Admin View — Updating order status to Shipped"],
  ["1:24", "Admin View — Users & secure logout"],
  ["1:29", "Outro — Stack & live demo summary"]
];

function cleanUrl(u) {
  return (u || "").trim().replace(/\/+$/, "");
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function renderHeroAndLinks() {
  const live = cleanUrl(CONFIG.liveAppUrl);
  const admin = cleanUrl(CONFIG.adminLoginUrl) || (live ? `${live}/admin/login` : "");
  const actions = document.getElementById("heroActions");
  const buttons = [];
  if (live) {
    buttons.push(`<a class="btn btn-primary" href="${esc(live)}" target="_blank" rel="noopener noreferrer">Open Live Store ↗</a>`);
    buttons.push(`<a class="btn btn-accent" href="${esc(admin)}" target="_blank" rel="noopener noreferrer">Open Admin Panel ↗</a>`);
  } else {
    buttons.push(`<a class="btn btn-primary" href="#access">Live Demo Setup</a>`);
    buttons.push(`<a class="btn btn-accent" href="#video">Watch Walkthrough</a>`);
  }
  buttons.push(`<a class="btn btn-outline" href="${esc(CONFIG.githubUrl)}" target="_blank" rel="noopener noreferrer">View GitHub Code ↗</a>`);
  actions.innerHTML = buttons.join("");

  const inline = document.getElementById("inlineLiveLink");
  if (live && inline) {
    inline.innerHTML = `<a href="${esc(live)}" target="_blank" rel="noopener noreferrer">${esc(live)}</a>`;
  }

  document.getElementById("footerAuthor").textContent = CONFIG.authorName;
  const links = [`<a href="${esc(CONFIG.githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a>`];
  if (live) links.unshift(`<a href="${esc(live)}" target="_blank" rel="noopener noreferrer">Live Store</a>`);
  if (CONFIG.linkedinUrl) links.push(`<a href="${esc(CONFIG.linkedinUrl)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`);
  if (CONFIG.contactEmail) links.push(`<a href="mailto:${esc(CONFIG.contactEmail)}">${esc(CONFIG.contactEmail)}</a>`);
  document.getElementById("footerLinks").innerHTML = links.join("");
}

function renderFlows() {
  const tabs = document.getElementById("flowTabs");
  const pipeline = document.getElementById("pipeline");
  const detail = document.getElementById("flowDetail");

  function select(id) {
    const flow = FLOWS.find((f) => f.id === id) || FLOWS[0];
    tabs.querySelectorAll("button").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.id === flow.id));
    });
    pipeline.innerHTML = flow.steps.map((s, i) => `
      <div class="pipe-node">
        <span class="pipe-num">Step ${i + 1}</span>
        <strong>${esc(s.title)}</strong>
        <p>${esc(s.text)}</p>
      </div>
    `).join("");
    detail.innerHTML = `
      <div class="flow-detail-row">
        <span class="method-pill">${esc(flow.method)}</span>
        <code>${esc(flow.endpoint)}</code>
      </div>
      <div><strong>In plain English:</strong> ${esc(flow.plain)}</div>
    `;
  }

  tabs.innerHTML = FLOWS.map((f, idx) => `
    <button class="flow-tab" type="button" role="tab" data-id="${esc(f.id)}" aria-selected="${idx === 0}">${esc(f.label)}</button>
  `).join("");
  tabs.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-id]");
    if (btn) select(btn.dataset.id);
  });
  select(FLOWS[0].id);

  document.getElementById("dbGrid").innerHTML = DB_COLLECTIONS.map((c) => `
    <article class="db-card">
      <code>${esc(c.name)}</code>
      <p>${esc(c.desc)}</p>
      <small>${esc(c.key)}</small>
    </article>
  `).join("");
}

function renderTechAndMethods() {
  document.getElementById("techGrid").innerHTML = TECH_GROUPS.map((g) => `
    <article class="card tech-group">
      <h3>${esc(g.title)}</h3>
      <ul class="tech-list">
        ${g.items.map(([k, v]) => `<li class="tech-item"><strong>${esc(k)}</strong><span>${esc(v)}</span></li>`).join("")}
      </ul>
    </article>
  `).join("");

  document.getElementById("methodsGrid").innerHTML = METHODS.map((m) => `
    <article class="card method-card">
      <span class="method-tag">${esc(m.tag)}</span>
      <h3>${esc(m.title)}</h3>
      <p>${esc(m.text)}</p>
    </article>
  `).join("");
}

function renderGallery() {
  const filters = document.getElementById("shotFilters");
  const grid = document.getElementById("galleryGrid");
  const dlg = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightboxImg");
  const lbTitle = document.getElementById("lightboxTitle");
  const lbCap = document.getElementById("lightboxCaption");
  let active = "all";
  let currentList = SHOTS.slice();
  let currentIdx = 0;

  function draw() {
    currentList = active === "all" ? SHOTS : SHOTS.filter((s) => s.group === active);
    filters.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === active)));
    grid.innerHTML = currentList.map((s, idx) => `
      <button class="shot-card" type="button" data-idx="${idx}">
        <img src="${esc(s.src)}" alt="${esc(s.title)}" loading="lazy" />
        <div class="shot-meta">
          <strong>${esc(s.title)}</strong>
          <span>${esc(s.group === "admin" ? "Admin Panel" : "Customer View")}</span>
        </div>
      </button>
    `).join("");
  }

  function openLightbox(idx) {
    currentIdx = (idx + currentList.length) % currentList.length;
    const item = currentList[currentIdx];
    lbImg.src = item.src;
    lbImg.alt = item.title;
    lbTitle.textContent = item.title;
    lbCap.textContent = item.caption;
    if (!dlg.open) dlg.showModal();
  }

  filters.innerHTML = [
    ["all", `All (${SHOTS.length})`],
    ["customer", "Customer View (3)"],
    ["admin", "Admin Panel (5)"]
  ].map(([k, lbl]) => `<button class="filter-btn" type="button" data-filter="${k}" aria-pressed="${k === "all"}">${lbl}</button>`).join("");

  filters.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-filter]");
    if (b) { active = b.dataset.filter; draw(); }
  });
  grid.addEventListener("click", (e) => {
    const c = e.target.closest("button[data-idx]");
    if (c) openLightbox(Number(c.dataset.idx));
  });
  document.getElementById("lightboxClose").addEventListener("click", () => dlg.close());
  document.getElementById("lightboxPrev").addEventListener("click", () => openLightbox(currentIdx - 1));
  document.getElementById("lightboxNext").addEventListener("click", () => openLightbox(currentIdx + 1));
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  draw();
}

function renderVideo() {
  const card = document.getElementById("videoCard");
  const url = (CONFIG.videoUrl || "").trim();
  const local = (CONFIG.localVideoFile || "").trim();
  let mediaHtml = "";

  if (local) {
    mediaHtml = `
      <div class="video-box">
        <video controls preload="metadata" poster="./images/homepage_customer.png">
          <source src="${esc(local)}" type="video/mp4" />
        </video>
      </div>`;
  } else if (url) {
    mediaHtml = `
      <div class="video-box">
        <img src="./images/homepage_customer.png" alt="Walkthrough video preview" />
        <div class="video-overlay">
          <div>
            <p style="margin:0 0 0.9rem;font-weight:600;">Watch the full Client + Admin walkthrough</p>
            <a class="btn btn-accent" href="${esc(url)}" target="_blank" rel="noopener noreferrer">▶ Play Demo Video ↗</a>
          </div>
        </div>
      </div>`;
  } else {
    mediaHtml = `
      <div class="video-box">
        <img src="./images/homepage_customer.png" alt="Walkthrough video preview" />
        <div class="video-overlay">
          <div>
            <p style="margin:0 0 0.5rem;font-weight:700;font-size:1.05rem;">Captioned Demo Video Ready to Attach</p>
            <p style="margin:0;font-size:0.88rem;opacity:0.92;max-width:34ch;">Upload the recorded MP4 to YouTube (Unlisted), Loom, or Google Drive, then paste its link into <code>showcase/app.js</code> (<code>videoUrl</code>).</p>
          </div>
        </div>
      </div>`;
  }

  const chaptersHtml = CHAPTERS.map(([t, label]) => `<li><code>${esc(t)}</code><span>${esc(label)}</span></li>`).join("");
  card.innerHTML = `
    ${mediaHtml}
    <div>
      <h3 style="margin:0 0 0.35rem;">What the Walkthrough Covers</h3>
      <p class="muted" style="margin:0;font-size:0.92rem;">Silent captioned MP4 so it is easy to watch anywhere — with both customer shopping and live admin actions.</p>
      <ul class="chapter-list">${chaptersHtml}</ul>
    </div>
  `;
}

document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("navToggle");
  const nav = document.getElementById("siteNav");
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  });

  renderHeroAndLinks();
  renderFlows();
  renderTechAndMethods();
  renderGallery();
  renderVideo();
});
