# NOVORA — Curved 3D Product Archive Design System (`DESIGN.md`)

## 1. Visual Identity & Creative Philosophy
- **Brand Name:** **NOVORA**
- **Secondary Descriptor:** **PRODUCT ARCHIVE**
- **Tagline:** **A New Dimension of Shopping.**
- **Art Direction:** Tactile printed museum catalog meets interactive curved 3D spatial product archive (inspired by the Leon Vasari Curved Archive structural grammar, re-engineered completely for physical product collections, Khronos 3D Commerce PBR hardware models, and full-stack MERN commerce).
- **Zero Legacy Clutter:** No dark obsidian showroom walls, no champagne gold gradients, no neon glows, no generic card-grid homepage, no VHS tapes, and no random Japanese lettering.

## 2. Permanent Locked Color System
```css
:root {
  --paper: #ECE8E0;   /* Primary tactile paper background */
  --sheet: #F3F0EA;   /* Expanded paper detail sheet, product inspector & shopping bag */
  --ink: #141414;     /* Primary descriptive editorial typography & crisp rules */
  --muted: #6D6A63;   /* Secondary cataloging metadata, stock & dates */
  --cobalt: #1F3FB0;  /* Brand sculpture, navigation, headings, arrows, ruler, blueprints & primary actions */
  --rule: rgba(20, 20, 20, 0.9);
  --ease: cubic-bezier(.2, .8, .2, 1);
}
```
- **Product Material Fidelity:** Physical 3D products and studio plates ALWAYS retain their authentic real-world colors (Sony Black / Platinum Silver, Apple Grade 5 Titanium, Apple Sky Blue Aluminum). Semantic status colors (`#1F6B43` success, `#8F5A12` warning, `#A62822` danger) are restricted to functional inventory, validation, and order badges.

## 3. Paper Grain Texture
Applied globally via a fixed non-interactive `PaperGrainOverlay` (`pointer-events: none; mix-blend-mode: multiply; opacity: 0.56`) using a 220×220px stitchable SVG `<feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/>` with warm neutral `<feColorMatrix>`. Never applied directly onto WebGL product PBR shaders.

## 4. Typography System (Self-Hosted SIL OFL 1.1)
- **Display, Navigation, Captions & Labels:** `Inter Tight` (variable weight `100–900`, `/fonts/inter-tight-regular.woff2`) — oversized cobalt headings (`clamp(28px, 3.4vw, 46px)` shelf, `clamp(40px, 4.6vw, 72px)` detail sheet), tight display tracking (`-0.02em`), crisp small uppercase cataloging labels (`10.5px`, `0.14em` tracking).
- **Editorial Descriptions & Technical Notes:** `Newsreader` (variable weight `200–800`, regular & italic, `/fonts/newsreader-regular.woff2`, `/fonts/newsreader-italic.woff2`).
- **Engineering Dimensions & Blueprints:** System monospace (`ui-monospace, Menlo, monospace`).

## 5. Curved 3D Spatial Mathematics (`P = 1400`)
Both the **Curved Category Archive** (all 9 real MongoDB categories) and **Curved Individual-Product Archive** use CSS 3D `preserve-3d` with `perspective: 1400px` and the exact reference equations:
- Depth scale falloff: `scl(u) = 1 / (1 + Math.pow(Math.abs(u) / U, 1.6))`
- Cumulative screen-space arc-length integral `XS` ensuring receding spines pack naturally tighter toward the wings.
- Smooth center expansion `B(r)` and `F(r)` opening `90°` (`rotY = ... - 90 * o`) to reveal the active front face without overlapping neighbors.
- Physical 5-face collector cases (`front cover`, `spine`, `back`, `top`, `bottom`) with perspective-aware shading (`--shade`) and soft radial floor contact shadow.

## 6. Motion & Interaction Grammar
- **No Crossfades:** Text swaps use clipped mask slides (`translateY(105%)` → `0%`, `cubic-bezier(.2, .8, .2, 1)`).
- **Expanding Paper Sheet:** Opening a category or product reads `getBoundingClientRect()` and expands a `--sheet` (`#F3F0EA`) layer via `clip-path: inset(...)` (`~680ms`, interruptible) followed by SVG `feTurbulence`/`feDisplacementMap` **ink-bleed** artwork reveal.
- **Scroll Transition:** Opening 3D `NOVORA` sculpture transitions smoothly into the curved category archive via continuous scroll-linked progress (`0–25%` perspective/shadow shift → `25–60%` rise & scale-out + halftone backdrop reveal → `60–100%` curved shelf settle; fully reversible scrolling up; never traps vertical page scroll).
- **Reduced Motion:** `prefers-reduced-motion: reduce` instantly settles springs, disables idle turntable animations, and eliminates sweeping transitions.

## 7. Hybrid Rendering & Performance Architecture
- **DOM + CSS 3D** for the curved category & product archives (60 FPS even without WebGL).
- **React Three Fiber + Three.js** mounted lazily for the interactive **NOVORA 3D cobalt wordmark** (right-click + left-drag + touch rotation + spring return) and the **Full-Screen Product Inspection Studio** (real Khronos 3DC 1:1 meter GLB models + selective Depth of Field + **Cobalt Blueprint View** with orthographic SVG drawings and live 3D wireframe toggle).
- **Custom Circular Desktop Cursor (`ArchiveCursor`):** Thin ink circle normally; smaller on spines/buttons; solid cobalt circle labeled `EXPLORE` over active category cover and `VIEW` over active product; automatically disabled on touch pointers.

## 8. Accessibility, Mobile & Classic Commerce
- Responsive mobile sizing (`--H: min(64vw, 39svh)`, `--cy: 44%`), touch dragging, scrollable detail sheets, full keyboard arrow/Enter/Escape navigation.
- Complete MERN checkout, cart, orders, profile, SEO metadata, and admin dashboard preserved cleanly in the same warm paper & cobalt system.
