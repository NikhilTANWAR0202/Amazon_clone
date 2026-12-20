---
trigger: always_on
---
# Project Verification & Performance Rules (Adapted from ECC @ 58749dc & Hallmark @ 04977e1)

- Never claim a fix or test passed without executing it and observing real output.
- Lazy-load Three.js / React Three Fiber chunks so WebGL never blocks homepage LCP; always provide static image fallbacks and `WebGLErrorBoundary`.
- Respect `prefers-reduced-motion: reduce`, cap WebGL `dpr` at `[1, 1.5]`, and mount at most one active WebGL canvas at a time.
- Run backend (`node --test`), frontend build (`npm run build`), `npm audit`, and multi-viewport Playwright checks (`360px` to `1920px`) before requesting approval.
