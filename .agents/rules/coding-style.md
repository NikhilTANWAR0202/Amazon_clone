---
trigger: always_on
---
# Project Coding Style (Adapted from ECC @ 58749dc)

- Keep React components, Express controllers, and utility modules focused and single-responsibility.
- Use design tokens from `client/src/styles/tokens.css` rather than raw hex colors or ad-hoc font declarations.
- Wrap every Express async route handler with `asyncHandler` so rejections propagate cleanly to `errorHandler`.
- Never spread untrusted `req.body` or API objects directly into Mongoose mutations or React Three Fiber JSX props.
- Keep commits small, scoped, and verified with automated tests and a production build.
