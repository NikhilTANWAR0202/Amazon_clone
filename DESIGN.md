# Design System (`DESIGN.md`) — Aurelia Market

> **Brand Identity:** **Aurelia Market** — *An independent Amazon-inspired full-stack MERN & 3D commerce demonstration (portfolio project, not affiliated with Amazon.com, Inc.).*  
> **Design Synthesis:** Combines **Amazon-grade shopping utility** (fast search, dense scannable catalog, transparent delivery/stock facts, clear checkout) with **Apple-inspired 3D hardware staging**, **Airbnb-inspired marketplace discovery & sticky buy-box UX**, and **Stripe-inspired tabular-numeric precision** — strictly governed by **Hallmark** anti-AI-slop rules.

---

## 1. Visual Direction & Non-Negotiables

### Aesthetic Identity
- **Navigation chrome:** Deep midnight navy and charcoal ink — familiar commerce trust and unmistakable orientation.
- **Shopping canvas:** Warm alabaster and crisp gallery surfaces so products and 3D models remain the visual focal point.
- **Conversion accent:** One controlled warm burnt-orange/amber accent (`--color-accent`) reserved strictly for primary purchase CTAs, active indicators, and search submission.
- **3D stage:** Soft architectural slate/graphite chamber with controlled warm-amber rim light and grounded contact shadows.

### Explicitly Forbidden (Hallmark Floor Gates)
- Zero purple-to-blue or cyan-on-dark gradients; zero neon glowing borders or aurora blobs.
- Zero uppercase micro-eyebrows (`<= 15px` uppercase with wide letter-spacing) above headings or cards.
- Zero middle-dot metadata chains (`A · B · C`), glued CTA arrows (`Shop now →`), or decorative pulsing dots.
- Zero nested cards (never put a bordered card inside a bordered card).
- Zero emoji used as UI icons (use `react-icons` consistently).
- Zero `transition: all`, zero `100vw`, zero `vh` (use `dvh`/`svh`), zero `overflow-x: hidden` on root (use `overflow-x: clip`).
- Zero fake discounts, fabricated ratings, or unbacked marketing claims.

---

## 2. Color System (OKLCH Tokens in `client/src/styles/tokens.css`)

All component styles consume CSS custom properties exclusively (no raw ad-hoc hex values in JSX/CSS modules):

| Token | Value (OKLCH / Fallback) | Role | Contrast Notes |
| :--- | :--- | :--- | :--- |
| `--color-nav-bg` | `oklch(0.20 0.024 252)` (`#131b26`) | Top navigation bar & dark hero stage | >= 12:1 with `--color-nav-ink` |
| `--color-nav-sub` | `oklch(0.26 0.022 250)` (`#1f2a38`) | Category bar & admin sidebar | >= 9:1 with `--color-nav-ink` |
| `--color-nav-ink` | `oklch(0.97 0.006 250)` (`#f4f6f9`) | Primary text on dark chrome | WCAG AAA |
| `--color-nav-muted` | `oklch(0.80 0.012 250)` (`#bcc5d3`) | Secondary labels on dark chrome | >= 7:1 on `--color-nav-bg` |
| `--color-canvas` | `oklch(0.975 0.005 85)` (`#f7f6f3`) | Main shopping page background | Tinted warm neutral |
| `--color-surface` | `oklch(0.995 0.003 85)` (`#fdfcfa`) | Product cards, buy box, modals, admin tables | Clean gallery surface |
| `--color-surface-subtle` | `oklch(0.955 0.007 250)` (`#eff1f5`) | Image wells, table headers, tinted sections | No border needed |
| `--color-ink` | `oklch(0.20 0.020 255)` (`#161e2b`) | Primary headings & body copy | >= 14:1 on `--color-surface` |
| `--color-ink-secondary` | `oklch(0.40 0.018 255)` (`#455164`) | Descriptions & metadata | >= 7.5:1 on `--color-surface` |
| `--color-ink-muted` | `oklch(0.50 0.015 255)` (`#606d80`) | Captions, hints, old prices | >= 4.9:1 on `--color-surface` (WCAG AA) |
| `--color-rule` | `oklch(0.88 0.010 250)` (`#d9dee6`) | `1px` hairlines & dividers | Clean separation |
| `--color-accent` | `oklch(0.62 0.165 48)` (`#c95c0f`) | Primary CTA fill (`#fff` ink = 4.6:1 AA) | Single primary button fill |
| `--color-accent-hover` | `oklch(0.55 0.165 48)` (`#ad4b08`) | Primary CTA hover/active | >= 5.8:1 with white ink |
| `--color-accent-soft` | `oklch(0.95 0.045 65)` (`#fdf0df`) | Subtle deal/3D indicator pill bg | Paired with `--color-accent-ink` |
| `--color-accent-ink` | `oklch(0.42 0.125 48)` (`#7e3505`) | Text on `--color-accent-soft` | >= 7:1 contrast |
| `--color-focus` | `oklch(0.56 0.18 252)` (`#1f6feb`) | `:focus-visible` `2px` outline (`2px` offset) | >= 4.5:1 contrast |
| `--color-success` | `oklch(0.48 0.13 155)` (`#137547`) | In-stock / Delivered / Verified states | >= 5.4:1 on light surface |
| `--color-warning` | `oklch(0.53 0.14 75)` (`#945c00`) | Low-stock / Processing states | >= 5.2:1 on light surface |
| `--color-danger` | `oklch(0.50 0.19 25)` (`#b92b27`) | Out-of-stock / Destructive / Error states | >= 5.6:1 on light surface |

---

## 3. Typography

- **Font families (2 primary + 1 utility monospace):**
  - Display & UI Sans: `'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` (system fallback loads instantly with zero FOIT; optional Google Fonts swap only if desired — we use crisp system geometric/humanist stack so LCP has zero third-party font blocking and strict CSP stays clean!).
  - Numeric & Code Utility: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` (for order IDs, SKUs, and JSON specs).
- **Scale & Line-Height:**
  - `--text-hero`: `clamp(2rem, 3.6vw, 3.15rem)` · weight `700` · line-height `1.10` · tracking `-0.025em` · `text-wrap: balance`
  - `--text-section`: `clamp(1.5rem, 2.2vw, 2rem)` · weight `700` · line-height `1.18` · tracking `-0.02em`
  - `--text-title`: `1.25rem` (`20px`) · weight `600` · line-height `1.3`
  - `--text-lead`: `1.0625rem` (`17px`) · weight `400` · line-height `1.55`
  - `--text-body`: `1rem` (`16px`) · weight `400` · line-height `1.55` (max measure `68ch` in prose)
  - `--text-sm`: `0.875rem` (`14px`) · weight `400` / `600` · line-height `1.45`
  - `--text-xs`: `0.8125rem` (`13px`) · sentence case, **never tracked uppercase**
- **Tabular Numerics:** `font-variant-numeric: tabular-nums` is mandatory on every price, strike-through old price, cart subtotal, GST/shipping line, stock count, rating score, and admin KPI.

---

## 4. Spacing, Layout & Grid System

- **Spacing Scale (`4px` base):** `--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-6: 24px`, `--space-8: 32px`, `--space-10: 40px`, `--space-12: 48px`, `--space-16: 64px`.
- **Container:** `.container` max-width `1360px`, centered, inline padding `clamp(16px, 3vw, 32px)`. At `1920px`, side gutters breathe while product grids stay capped at `4` columns (never stretching awkwardly wide).
- **Responsive Breakpoints:**
  - Mobile: `360px` – `639px` (1-col or compact 2-col catalog, drawer nav, sticky mobile buy bar)
  - Tablet: `640px` – `1023px` (2–3 col catalog, stacked hero)
  - Laptop/Desktop: `1024px` – `1920px+` (4-col product grid, 2-col 62%/38% PDP with sticky buy rail, 248px fixed admin sidebar)
- **Z-Index Ladder:** `--z-base: 1`, `--z-raised: 10`, `--z-dropdown: 100`, `--z-sticky: 200`, `--z-nav: 300`, `--z-modal: 400`, `--z-toast: 500`.

---

## 5. Surfaces, Shadows & Radii

- **Surface Ladder:** Canvas (`--color-canvas`) → Tinted Well (`--color-surface-subtle`, no border) → Elevated Card (`--color-surface` + `1px solid var(--color-rule)` OR soft shadow, never heavy border + heavy blur together).
- **Shadow Tokens:**
  - `--shadow-sm`: `0 1px 2px oklch(0.20 0.02 255 / 0.06)` (subtle resting elevation)
  - `--shadow-md`: `0 8px 24px oklch(0.20 0.02 255 / 0.10)` (card hover, dropdowns, sticky buy box)
  - `--shadow-lg`: `0 18px 44px oklch(0.18 0.025 255 / 0.16)` (modals, quick-view dialog, 3D stage)
- **Concentric Radii:** `--radius-sm: 6px` (tags, inputs), `--radius-md: 10px` (buttons, inner thumbnails), `--radius-lg: 14px` (cards, buy box), `--radius-xl: 18px` (hero stage, dialogs), `--radius-pill: 9999px` (search bar, filter chips, badges).

---

## 6. Components & Control States

- **Buttons (All 8 states: default, hover, `:focus-visible`, `:active`, disabled, loading, error, success):**
  - **Primary (`.btn-primary`):** Solid `--color-accent`, white text, `44px` min-height (`48px` on PDP buy CTA), `white-space: nowrap`. Only ONE filled primary button per visual group.
  - **Secondary (`.btn-secondary`):** `--color-surface` fill + `1px solid var(--color-rule)` + `--color-ink` text.
  - **Ghost / Quiet (`.btn-ghost`):** Transparent fill, tinted hover well.
  - **Danger (`.btn-danger`):** Outlined or solid `--color-danger` reserved for confirmed destructive actions.
- **Navigation:**
  - Single-row `64px` primary header (`--color-nav-bg`): Brand mark + independent demo subtitle, pill search bar with instant dropdown suggestions, Account menu, Orders, Wishlist badge, Cart badge, and mobile drawer toggle.
  - Clean `42px` secondary category strip (`--color-nav-sub`) with horizontal scroll on mobile (zero right-edge clipping at `360px`–`1920px`).
- **Product Cards:**
  - Pure CSS interactions (zero per-card WebGL canvases).
  - Fixed `4 / 3` media well (`--color-surface-subtle`) with subtle `scale(1.03)` image hover and optional restrained CSS tilt (`±2.5deg` max on desktop pointer hover, disabled on touch & `prefers-reduced-motion`).
  - Top-left restrained badge only when true (`3D View` if `model3d.modelUrl` exists, or real discount % when `oldPrice > price`). Top-right `36px` circular wishlist toggle (`44px` hit area via padding).
  - Concise 4-line body: Brand, 2-line clamped Title, Ink rating + review count, tabular Price + stock status, full-width Add to Cart + Quick View trigger.
- **Admin Dashboard:**
  - Clean operational light-surface workspace with `248px` dark slate sidebar (`--color-nav-bg`), **zero unnecessary 3D animations**, crisp KPI cards with `tabular-nums`, inline SVG data charts driven by real MongoDB aggregations, search/filter/pagination controls, and native `<dialog>` delete confirmation modal.

---

## 7. Motion & 3D Presentation Guidelines

- **Motion Tokens:** `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`, `--dur-fast: 140ms`, `--dur-med: 240ms`. Animate ONLY `transform` and `opacity` (and subtle `box-shadow`). Never block clicks or checkout actions.
- **Reduced Motion:** Global `@media (prefers-reduced-motion: reduce)` disables transforms, floating animations, shader motion, and smooth-scroll; 3D viewer defaults to static angle (`autoRotate = false`).
- **3D Product Presentation:**
  - **Hero Stage:** One lazy-loaded WebGL canvas containing the featured Sculta GLB product (subtle float + pointer parallax) over a lean custom navy/amber `ShaderMaterial` backdrop. Immediately paints a crisp static fallback poster first so LCP stays fast; falls back cleanly to static stage if WebGL is unavailable or reduced motion is active.
  - **PDP Interactive Viewer:** Tab/toggle between **Photo Gallery** (default LCP-safe view, always available!) and **Interactive 3D View** (lazy-loads R3F chunk on demand). Controls: drag 360° orbit, pinch/scroll zoom, auto-rotate toggle, Reset Camera, Fullscreen, and Finish/Color switcher for supported materials, plus clear **"Interactive 3D Concept Model"** disclosure note and keyboard/accessible alternative note.
  - **Resource Hygiene:** Cap `dpr={[1, 1.5]}`, pause offscreen via `IntersectionObserver`, and dispose geometries/materials on unmount.

---

## 8. Accessibility (WCAG 2.2 AA)

- Skip-to-content link, semantic `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`, single `<h1>` per page.
- Minimum `4.5:1` contrast for normal text and `3:1` for large text/UI controls/focus outlines (`2px solid var(--color-focus)`).
- Minimum `44x44px` touch targets for primary mobile buttons and controls; full keyboard accessibility (`Tab`, `Enter`, `Escape` closing dialogs/drawers/dropdowns).
- Explicit `<label htmlFor>` associations, `aria-invalid`, `aria-live="polite"` status regions for cart/search/form feedback, and 3-class image `alt` discipline.
