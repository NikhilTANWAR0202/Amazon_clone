# DESIGN.md — NOVORA 3D (Obsidian Gold Edition)

> Single permanent visual identity governing the 3D architectural showroom, classic shopping mode, product inspection interface, shopping bag, checkout, and admin console.

## 1. Brand Identity
- **Brand:** `NOVORA 3D`
- **3D Architectural Wordmark:** `NOVORA` + secondary descriptor `SPATIAL COMMERCE`
- **Edition:** `Obsidian Gold`
- **Tagline:** `A New Dimension of Shopping.`
- **Philosophy:** Dark luxury architectural flagship retail, cinematic studio lighting, responsive camera choreography, real camera-based depth of field, and intelligent product motion. Zero theme switchers, zero neon gaming aesthetics, zero Amazon clone patterns.

## 2. Locked Permanent Color System (75 / 15 / 10 Proportion)
| Role | Token | Hex | Proportion |
|---|---|---|---|
| Main Background | `--novora-bg` | `#08090B` | ~45% |
| Architectural Surfaces | `--novora-surface` | `#141518` | ~30% |
| Stone & Secondary Surfaces | `--novora-stone` | `#292724` | ~15% |
| Champagne Gold Accent | `--novora-gold` | `#C5A572` | ~7% |
| Brushed Bronze Accent | `--novora-bronze` | `#806747` | ~3% |
| Primary Typography | `--novora-ivory` | `#E8E1D6` | Ink on dark |
| Secondary Typography | `--novora-muted` | `#A7A19A` | Secondary ink |
| Subtle Hairline Borders | `--novora-border` | `#35312B` | Structural rules |

- Real products retain their authentic material colors; dark hardware is separated cleanly with controlled studio key, fill, and golden rim lighting.
- Functional stock, warning, and error states use restrained, WCAG-AA dark-surface semantic tones (`#79C79B`, `#E0B774`, `#E58D86`).

## 3. Architectural Language & Display Systems
- **Shell:** Double-height (`9.2m`) dark basalt & matte obsidian flagship nave with sweeping curved rear apse, 3 recessed warm-gold skylight coffers, graphite colonnade with champagne collars, honed dark stone floor inlaid with brass-champagne strips, and a `0.95m`-thick pierced obsidian entrance arch framed by smoked glass sidelights.
- **Fixture 1 — Recessed Arched Wall Alcoves:** Matte obsidian wall pierced with 3 semicircular arched niches backed with dark walnut architectural fluting, champagne cove lights, and individual product spotlight halos.
- **Fixture 2 — Capsule-Curved Demonstration Table:** Dark fluted timber apron topped with honed dark basalt slab, stepped slate risers, and suspended smoked-bronze signage blade.
- **Fixture 3 — Smoked-Glass Vitrines:** Brushed bronze-framed dark display vitrines on monolithic basalt plinths with warm concealed gallery top-lighting.
- **Central Exhibition Island:** Multi-tier dark basalt & champagne-reveal sculpture island hosting 3–4 dynamically animated featured/bestseller exhibits (backed by real MongoDB order/featured data).

## 4. Camera Choreography & Depth of Field
- **Fast Responsive Timings:** Logo response `150–250ms`, entrance glide `900ms`, department/rack transition `650–800ms`, product selection zoom `650–800ms`, synchronized product info panel reveal `220ms` *after* camera settles, return to showroom `700ms`. All transitions are immediately interruptible.
- **Multiple Inspection Angles:** `Three-Quarter`, `Side Profile`, `Low Hero`, and `Material Macro` camera angles calibrated to product scale.
- **Real Camera-Based Depth of Field:** `@react-three/postprocessing` `DepthOfField` dynamically targets the selected product's world coordinates on High/Medium quality tiers while dimming surrounding gallery lighting; Low quality falls back gracefully to spotlight isolation without post-processing overhead.

## 5. Featured Product Animation Rules
- **Data Integrity:** `"Bestseller"` badge appears strictly when backed by completed/paid MongoDB orders; otherwise admin-curated `isFeatured` items carry the honest `"Featured"` label.
- **Type-Aware Motion:** Headphones (slow float + 360° showcase + gentle tilt), Laptops (smooth physical hinge opening/closing + illuminated OLED screen), Smartphones (vertical float + front-to-back rotation showing triple camera & live screen), Smartwatches (floating showcase + luminous dial), Speakers (subtle pedestal turn + halo pulse).
- **Zero Conflict:** Regular shelf products stay still until hovered/selected; manual drag or `prefers-reduced-motion` immediately suspends idle motion.
