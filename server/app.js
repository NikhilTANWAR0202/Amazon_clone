import cookieParser from 'cookie-parser'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import path from 'path'
import { fileURLToPath } from 'url'
import { errorHandler, notFound } from './middleware/errorMiddleware.js'
import adminRoutes from './routes/adminRoutes.js'
import authRoutes from './routes/authRoutes.js'
import cartRoutes from './routes/cartRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'
import productRoutes from './routes/productRoutes.js'
import reviewRoutes from './routes/reviewRoutes.js'
import userRoutes from './routes/userRoutes.js'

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
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://checkout.razorpay.com'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        frameSrc: ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
        connectSrc: ["'self'", 'https://api.razorpay.com', 'https://lumberjack.razorpay.com'],
        upgradeInsecureRequests: isProd && isHttpsClient ? [] : null
      }
    }
  })
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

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
      } catch (e) {}
      callback(new Error('Not allowed by CORS'))
    },
    credentials: true
  })(req, res, next)
})

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 })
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

// Serve uploaded files (matches uploadMiddleware.js destination) before SPA fallback
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')))

const clientDistPath = path.join(__dirname, '../client/dist')
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(clientDistPath))
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next()
    res.sendFile(path.join(clientDistPath, 'index.html'))
  })
} else {
  app.get('/', (req, res) => res.json({ status: 'ok' }))
}

app.use(notFound)
app.use(errorHandler)

export default app
