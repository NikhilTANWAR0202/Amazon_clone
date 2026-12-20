import crypto from 'crypto'
import fs from 'fs'
import multer from 'multer'
import path from 'path'

const uploadDir = path.join(process.cwd(), 'uploads')
try {
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })
} catch {
  // ignore directory race
}

const ALLOWED_MIME = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp']
])

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir)
  },
  filename: function (req, file, cb) {
    const ext = ALLOWED_MIME.get(file.mimetype) || '.jpg'
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`
    cb(null, `${unique}${ext}`)
  }
})

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase()
  const allowedExt = new Set(['.jpg', '.jpeg', '.png', '.webp'])
  if (ALLOWED_MIME.has(file.mimetype) && (!ext || allowedExt.has(ext))) {
    return cb(null, true)
  }
  const err = new Error('Only JPEG, PNG, and WebP images are allowed')
  err.statusCode = 400
  cb(err)
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per image
    files: 6
  }
})

export default upload
export { upload }
