const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

export const escapeRegex = (value) =>
  String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const sanitizeObject = (obj) => {
  if (!obj || typeof obj !== 'object') return obj
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item))
  }
  const clean = {}
  for (const [key, val] of Object.entries(obj)) {
    if (key.startsWith('$') || key.includes('.') || DANGEROUS_KEYS.has(key)) {
      continue
    }
    clean[key] = sanitizeObject(val)
  }
  return clean
}

export const sanitizeInputs = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body)
  }
  if (req.query && typeof req.query === 'object') {
    const cleanQuery = sanitizeObject(req.query)
    for (const k of Object.keys(req.query)) {
      if (!(k in cleanQuery)) delete req.query[k]
    }
    Object.assign(req.query, cleanQuery)
  }
  if (req.params && typeof req.params === 'object') {
    const cleanParams = sanitizeObject(req.params)
    Object.assign(req.params, cleanParams)
  }
  next()
}

export const createCsrfOriginGuard = ({ allowedOrigins, isProd }) => (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  if (!isProd) return next()
  // Only enforce Origin/Referer check on cookie-authenticated mutations
  if (!req.cookies?.token) return next()

  const originHeader = req.headers.origin
  const refererHeader = req.headers.referer
  const reqHost = req.headers['x-forwarded-host'] || req.headers.host

  const isTrusted = (rawUrl) => {
    if (!rawUrl) return false
    try {
      const parsed = new URL(rawUrl)
      const normalized = `${parsed.protocol}//${parsed.host}`
      if (allowedOrigins.includes(normalized)) return true
      if (reqHost && parsed.host === reqHost) return true
    } catch {
      return false
    }
    return false
  }

  if (originHeader) {
    if (isTrusted(originHeader)) return next()
    return res.status(403).json({ message: 'Forbidden cross-site request origin' })
  }
  if (refererHeader) {
    if (isTrusted(refererHeader)) return next()
    return res.status(403).json({ message: 'Forbidden cross-site referer' })
  }
  // Same-origin non-browser clients (e.g. curl with cookie) may omit Origin/Referer; allow unless mismatched
  next()
}
