import cookieParser from 'cookie-parser'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import rateLimit from 'express-rate-limit'
import fs from 'fs'
import helmet from 'helmet'
import path from 'path'
import { fileURLToPath } from 'url'
import { errorHandler, notFound } from './middleware/errorMiddleware.js'
import { createCsrfOriginGuard, sanitizeInputs } from './middleware/securityMiddleware.js'
import adminRoutes from './routes/adminRoutes.js'
import authRoutes from './routes/authRoutes.js'
import cartRoutes from './routes/cartRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import { paymentWebhook } from './controllers/paymentController.js'
import paymentRoutes from './routes/paymentRoutes.js'
import productRoutes from './routes/productRoutes.js'
import reviewRoutes from './routes/reviewRoutes.js'
import userRoutes from './routes/userRoutes.js'
import asyncHandler from './utils/asyncHandler.js'
import { buildRobotsTxt, buildSitemapXml, getPublicOrigin, injectSeoIntoHtml } from './utils/seoInjector.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()
const app = express()
app.set('trust proxy', 1)

const isProd = process.env.NODE_ENV === 'production'
const isHttpsClient = (process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || '').startsWith('https://')

app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        scriptSrc: ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", 'https://checkout.razorpay.com'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        frameSrc: ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
        connectSrc: ["'self'", 'blob:', 'https://api.razorpay.com', 'https://lumberjack.razorpay.com'],
        workerSrc: ["'self'", 'blob:'],
        upgradeInsecureRequests: isProd && isHttpsClient ? [] : null
      }
    }
  })
)

app.post('/api/payment/webhook', express.raw({ type: 'application/json', limit: '256kb' }), paymentWebhook)
// Public, credential-free readiness signal for the separate static preview.
app.get('/store-ready', cors(), (req, res) => res.set('Cache-Control', 'no-store').json({ ready: true }))
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))
app.use(cookieParser())
app.use(sanitizeInputs)

const normalizeOrigin = (val) => (val || '').trim().replace(/\/+$/, '')
const allowedOrigins = [
  normalizeOrigin(process.env.CLIENT_URL),
  normalizeOrigin(process.env.RENDER_EXTERNAL_URL),
  !isProd ? 'http://localhost:5173' : ''
].filter(Boolean)

app.use('/api', (req, res, next) => {
  const reqHost = req.headers['x-forwarded-host'] || req.headers.host
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true)
      const clean = normalizeOrigin(origin)
      if (allowedOrigins.includes(clean)) return callback(null, true)
      if (!isProd && /^http:\/\/localhost:\d+$/.test(clean)) return callback(null, true)
      try {
        if (reqHost && new URL(clean).host === reqHost) return callback(null, true)
      } catch {
        // invalid Origin header
      }
      callback(new Error('Not allowed by CORS'))
    },
    credentials: true
  })(req, res, next)
})

app.use('/api', createCsrfOriginGuard({ allowedOrigins, isProd }))

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 300,
  standardHeaders: true,
  legacyHeaders: false
})
app.use('/api', limiter)

app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/users', userRoutes)
app.use('/api/payment', paymentRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/orders', orderRoutes)

// SEO discovery routes
app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(buildRobotsTxt(getPublicOrigin(req)))
})

app.get(
  '/sitemap.xml',
  asyncHandler(async (req, res) => {
    const xml = await buildSitemapXml(getPublicOrigin(req))
    res.type('application/xml').send(xml)
  })
)

// Uploaded product images with nosniff header
app.use(
  '/uploads',
  express.static(path.join(process.cwd(), 'uploads'), {
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cache-Control', 'public, max-age=86400')
    }
  })
)

const clientDistPath = path.join(__dirname, '../client/dist')
const modelsStaticPath = isProd
  ? path.join(clientDistPath, 'models')
  : path.join(__dirname, '../client/public/models')
const studioAssetsPath = isProd
  ? path.join(clientDistPath, 'studio-assets')
  : path.join(__dirname, '../client/public/studio-assets')
const blueprintsPath = isProd
  ? path.join(clientDistPath, 'blueprints')
  : path.join(__dirname, '../client/public/blueprints')
const archiveCasesPath = isProd
  ? path.join(clientDistPath, 'archive-cases')
  : path.join(__dirname, '../client/public/archive-cases')
const fontsPath = isProd
  ? path.join(clientDistPath, 'fonts')
  : path.join(__dirname, '../client/public/fonts')

for (const [mount, dir] of [
  ['/studio-assets', studioAssetsPath],
  ['/blueprints', blueprintsPath],
  ['/archive-cases', archiveCasesPath],
  ['/fonts', fontsPath]
]) {
  app.use(
    mount,
    express.static(dir, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff')
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      }
    })
  )
}

app.use(
  '/assets/products',
  express.static(path.join(__dirname, '../assets/products'), {
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      if (filePath.endsWith('.glb')) {
        res.setHeader('Content-Type', 'model/gltf-binary')
      } else if (filePath.endsWith('.svg')) {
        res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8')
      }
    }
  })
)

app.use(
  '/models',
  express.static(modelsStaticPath, {
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff')
      if (filePath.endsWith('.glb')) {
        res.setHeader('Content-Type', 'model/gltf-binary')
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      }
    }
  })
)

if (isProd) {
  app.use(
    express.static(clientDistPath, {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
        }
      }
    })
  )

  app.get(
    '*',
    asyncHandler(async (req, res, next) => {
      if (req.path.startsWith('/api')) return next()
      const indexPath = path.join(clientDistPath, 'index.html')
      const template = fs.readFileSync(indexPath, 'utf8')
      const { status, html } = await injectSeoIntoHtml(template, req)
      res.status(status).type('text/html').send(html)
    })
  )
} else {
  app.get('/', (req, res) => res.json({ status: 'ok', mode: process.env.NODE_ENV || 'development' }))
}

app.use(notFound)
app.use(errorHandler)

export default app
