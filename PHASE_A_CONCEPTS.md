# Phase A — NOVORA 3D Visual & Architectural Concepts

**Branch:** `feature/novora-3d-showroom` (branched cleanly from verified commit `d4c137c`)  
**Brand Identity:** **NOVORA 3D** — *Step Inside. Explore. Discover.* (`client/src/config/brand.js`)  
**Live Interactive Concept Lab:** http://localhost:5005/concept-lab  
**Status:** **STOPPED AT PHASE A APPROVAL GATE** — Awaiting your choice of visual direction before Phase B interactive prototype implementation.

---

## Live Database & Asset Grounding

All screenshots below are **real live WebGL renders** captured directly from the running React 19 + React Three Fiber v9 + Express + MongoDB application (`http://localhost:5005/concept-lab`), populated from your actual isolated local MongoDB database (`36` products across `9` real categories: `Electronics`, `Kitchen`, `Fashion`, `Sports`, `Home`, `Mobiles`, `Laptops`, `Gaming`, `Books`; `11` with local Sculta `.glb` 3D models). Zero AI-generated reference mockups were used.

---

## Side-by-Side Comparison of the 3 Architectural Concepts

| Dimension | Concept 1: **Solaris Pavilion** *(Recommended)* | Concept 2: **Obsidian Atelier** | Concept 3: **Aero Atrium** |
|---|---|---|---|
| **Architectural Identity** | Sunlit travertine limestone & fluted white-oak architectural flagship with a sculpted champagne-brass arched portal | Nocturnal honed dark-basalt & ribbed-obsidian museum gallery with forged-copper illuminated monolith portal | Bright daylight speckled-terrazzo & ribbed white-concrete concourse with cantilevered glass canopy & cobalt rails |
| **3D `NOVORA 3D` Sculpture** | Geometric bold (`helvetiker_bold`) brushed champagne brass & dark bronze bevels | Sculptural serif (`optimer_bold`) brushed titanium & glowing forged-copper bevels | Precision-milled (`helvetiker_bold`) anodized silver with deep cobalt side bevels |
| **Lighting & Mood** | Warm architectural daylight, skylight troughs, soft floor reflections | Dramatic theatrical spotlights, high-contrast dark gallery atmosphere | Crisp uniform daylight studio illumination, airy modern retail |
| **Product Legibility** | **Best overall balance** — flatters both dark electronics (headphones, laptops, speakers) AND bright lifestyle/fashion/home photography | Best theatrical drama for hardware & audio; darker backdrop makes some dark-framed products recede unless spotlighted | Very high daytime clarity; cooler/clinical feel compared to Solaris's luxury warmth |
| **HUD & Accessibility** | Warm ivory frosted glass + deep charcoal ink (highest daylight WCAG AA contrast) | Smoked obsidian frosted glass + alabaster ink + copper accents | Crisp architectural white glass + deep slate ink + cobalt active states |
| **Best Interview Impression** | Feels like an original architectural luxury flagship (not Amazon, not generic dark-gamer WebGL) | High visual drama ("wow factor" on entry) for hardware/gaming showcase | Clean Swiss/Nordic tech pavilion feel |

---

## Strongest Recommendation: **Concept 1 — Solaris Pavilion**

1. **Zero Generic "Dark 3D Demo" Cliché:** Most portfolio Three.js demos default to a black background with glowing neon. **Solaris Pavilion** feels like walking into an authentic, sunlit Milan/Tokyo physical retail flagship (fluted oak walls, honed travertine floor tiles, brass archways, warm ivory frosted HUD).
2. **Flatters Every Single One of Your 9 Real Categories:** Dark hardware (`headphones`, `laptops`, `smartphones`, `speakers`) pops dramatically against warm limestone & oak, while `Fashion`, `Home`, `Kitchen`, and `Books` plaques remain bright, inviting, and readable.
3. **Optimal Contrast & Readability:** Warm ivory HUD glass with deep charcoal text and warm bronze buttons delivers crisp legibility during HR screen shares and mobile reviews.

*(Alternative: If you prefer maximum dark-mode theatrical drama, **Concept 2 — Obsidian Atelier** is a very strong runner-up, and we can even support switching between Solaris & Obsidian in Settings later!)*

---

## Verified Screenshot Index (`docs/screenshots/phase-a/`)

### Concept 1 — Solaris Pavilion (Recommended)
- 3D Brand Entrance: `docs/screenshots/phase-a/concept_solaris_entrance.png`
- Right-Click 3D Logo Rotation Proof: `docs/screenshots/phase-a/concept_solaris_logo_rotated.png`
- Main Showroom (Wide): `docs/screenshots/phase-a/concept_solaris_showroom.png`
- Close-Up Product Rack: `docs/screenshots/phase-a/concept_solaris_rack.png`
- Product Inspection + HTML Details Panel: `docs/screenshots/phase-a/concept_solaris_inspect.png`
- Mobile Interface (`390×844`): `docs/screenshots/phase-a/concept_solaris_mobile.png`

### Concept 2 — Obsidian Atelier
- 3D Brand Entrance: `docs/screenshots/phase-a/concept_obsidian_entrance.png`
- Main Showroom (Wide): `docs/screenshots/phase-a/concept_obsidian_showroom.png`
- Close-Up Product Rack: `docs/screenshots/phase-a/concept_obsidian_rack.png`
- Product Inspection + HTML Details Panel: `docs/screenshots/phase-a/concept_obsidian_inspect.png`
- Mobile Interface (`390×844`): `docs/screenshots/phase-a/concept_obsidian_mobile.png`

### Concept 3 — Aero Atrium
- 3D Brand Entrance: `docs/screenshots/phase-a/concept_aero_entrance.png`
- Main Showroom (Wide): `docs/screenshots/phase-a/concept_aero_showroom.png`
- Close-Up Product Rack: `docs/screenshots/phase-a/concept_aero_rack.png`
- Product Inspection + HTML Details Panel: `docs/screenshots/phase-a/concept_aero_inspect.png`
- Mobile Interface (`390×844`): `docs/screenshots/phase-a/concept_aero_mobile.png`
