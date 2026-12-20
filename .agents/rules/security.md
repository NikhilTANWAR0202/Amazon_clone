---
trigger: always_on
---
# Project Security Rules (Adapted from ECC @ 58749dc & Cloudflare Security Audit Skill @ ff8913c)

- Never commit secrets, `.env` files, real tokens, or hardcoded credentials.
- Recompute all order prices, GST, shipping, discounts, and totals strictly on the server from MongoDB `Product` documents.
- Perform inventory updates atomically (`stock: { $gte: qty }`) to prevent overselling race conditions.
- Sanitize MongoDB query inputs against `$`-operator injection and escape RegExp metacharacters on search strings.
- Enforce `protect` and `admin` middleware on every admin endpoint; never rely on frontend route hiding alone.
- Validate MIME types, extensions, and file sizes on all Multer uploads, and serve `/uploads` with `X-Content-Type-Options: nosniff`.
