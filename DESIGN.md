# DESIGN.md — NOVORA 3D (Champagne Edition)

**Brand:** `NOVORA 3D` (`NOVORA` / `SPATIAL COMMERCE`)  
**Design Edition:** `Champagne Edition`  
**Tagline:** *A New Dimension of Shopping.*  
**Single Config Source:** `client/src/config/brand.js` · **Tokens:** `client/src/styles/tokens.css`

---

## 1. Philosophy & Architectural Identity

NOVORA 3D — Champagne Edition is a timeless, sunlit architectural virtual flagship retail store powered by React Three Fiber and a full-stack MERN backend. It rejects generic marketplace grids, Amazon-style yellow/navy chrome, dark neon gaming clichés, and repetitive black rectangular racks.

Every visual surface — the double-height limestone atrium, the sculpted brushed-champagne `NOVORA` wordmark, recessed arched wall alcoves, curved limestone demonstration tables, bronze-framed glass display vitrines, studio inspection plinth, HUD navigation, Cart, Checkout, and Admin Console — belongs to **one permanent color family and architectural language**.

---

## 2. Locked Permanent Color System

| Role | Name | Hex | Proportion / Usage |
|---|---|---|---|
| **Main Background** | Warm Ivory | `#F4F0E8` | **70% (with Limestone)** — primary page canvas, sunlit plaster walls, HUD cards |
| **Architectural Surfaces** | Limestone | `#DED5C5` | Honed slab floors, structural columns, arched surrounds, inspection plinth |
| **Secondary Surfaces** | Soft Sand | `#E8DFD1` | Inset alcoves, secondary cards, pill fills, studio backdrop shelves |
| **Subtle Borders** | Sandstone Hairline | `#D0C2AF` | Crisp 1px architectural UI dividers, frame reveals, table rules |
| **Primary Brand Material** | Champagne | `#B79B76` | Sculpted 3D `NOVORA` wordmark, arch trim, shelf rails, floor inlays |
| **Dark Accents** | Brushed Bronze | `#806448` | **10% (with Charcoal)** — primary CTA buttons (`#806448` on `#F4F0E8` > 5.1:1 WCAG AA), vitrine mullions, active states |
| **Typography** | Warm Charcoal | `#292622` | All headings, body copy, prices (`tabular-nums`), dark product accents |

- **Strictly Forbidden Decorative Colors:** No blue, purple, bright orange, neon green, or unrelated gradients.
- **Exceptions:** Real products preserve their authentic colors; functional stock/error/warning indicators use muted accessible semantic tones (`#2F6F4E` success, `#8C6223` warning, `#9B3A32` danger).

---

## 3. Architectural Vocabulary (Zero Box Rooms)

1. **Double-Height Vaulted Skylight Atrium (`9.5m` ceiling):** Coffered daylight skylight bays with warm recessed architectural coves pouring natural daylight across honed limestone flooring.
2. **Curved Architectural Limestone Apse Walls:** Sweeping curved perimeter geometry replacing flat box corners; selective warm fluted-oak accent paneling strictly inside recessed feature alcoves (never across every wall).
3. **Monumental Arched Entrance Vestibule:** Deep limestone portal arch with chamfered stone piers, tall clear low-iron glass sidelights framed in slim brushed bronze, natural daylight glow, and a clear sightline into the illuminated flagship interior.
4. **3D Brand Sculpture (`NOVORA` / `SPATIAL COMMERCE`):** Wide-tracked, refined thin-extrusion (`0.08m` depth, subtle `0.014m` bevels) brushed satin champagne metal (`#C8AE8A` / `#B79B76`) with subtle metallic specular reflection, right-click & left-drag + touch inertia, and gentle spring-return.
5. **Diverse Integrated Display Fixtures (Zero Identical Black Frames):**
   - **Recessed Arched Wall Alcoves** with thick rounded floating limestone shelves and hidden warm LED wash coves (Electronics & Audio).
   - **Curved Sculptural Limestone & Champagne Demonstration Table** with honed travertine top and angled device risers (Laptops & Mobiles).
   - **Bronze-Framed Low-Iron Glass Display Vitrines & Museum Gallery Stands** on monolithic limestone bases (Cameras, Gaming, Fashion & Home).
6. **Multi-Tiered Studio Inspection Plinth:** Chamfered limestone stepped base, recessed brushed-champagne shadow reveal, soft ambient halo, 3-point + rim studio lighting, and soft floor contact shadows.

---

## 4. Typography & UI Restraint

- **Display / Architectural Headings:** Editorial high-contrast serif (`"Didot", "Bodoni 72", "Iowan Old Style", Georgia, serif`) with generous letter spacing for `NOVORA` and department titles.
- **Interface & Commerce Copy:** Clean geometric system sans (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`) with `font-variant-numeric: tabular-nums` on every price, stock figure, and KPI.
- **Minimal Navigation Bar:** Single clean floating architectural rail: `NOVORA` · `Explore` · `Departments` · `Search` · `Account` · `Cart`. Zero prototype concept switchers, zero numbered stage bars, zero oversized instruction banners.
- **Radii & Elevation:** Architectural restraint (`4px–12px` corners, hairline `#D0C2AF` borders, soft environmental shadows — no excessive blur glassmorphism or neon glows).

---

## 5. Responsive, Accessibility & Performance Guardrails

- **Dedicated Mobile Composition (`390×844`):** Adjusted FOV & camera pull-back so products remain large and centered, single compact top bar, bottom-sheet inspection drawer that never covers the 3D model, `>= 44px` touch targets, and zero horizontal overflow.
- **Adaptive Quality Levels (`Low` / `Medium` / `High`):** Adjusts `dpr`, shadow-map resolution, environment resolution, and contact shadows without altering the Champagne Edition architectural design.
- **Accessible Classic Shopping Mode & SEO:** Full accessible HTML storefront (`/products`, `/product/:id`, `/cart`, `/checkout`, `/admin`) sharing the exact same Champagne Edition tokens, dynamic SSR JSON-LD, `/robots.txt`, `/sitemap.xml`, `prefers-reduced-motion` support, and automatic WebGL fallback.
