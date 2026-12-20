---
name: verification-loop
description: Project-local verification checklist adapted from ECC (58749dc) for Aurelia Market MERN + 3D Commerce.
---
# Verification Loop

Run all 5 gates in order after any non-trivial change:
1. **Syntax & Build:** `npm run build` (`vite build`) and `node --check` on modified server files.
2. **Dependency Audit:** `npm audit` against isolated lockfile (`0 vulnerabilities` target).
3. **Backend Tests:** `npm test --workspace server` (auth, RBAC, NoSQL/regex safety, server-side order pricing, atomic stock, SEO/sitemap/robots).
4. **UI & Responsive Verification:** Playwright check across `360px`, `390px`, `768px`, `1024px`, `1440px`, `1920px` (0 console errors, 0 horizontal overflow, 3D viewer + WebGL fallback + admin flow).
5. **Visual Craft Check:** Inspect actual screenshots and run Hallmark `sloplint.mjs` static scan.
