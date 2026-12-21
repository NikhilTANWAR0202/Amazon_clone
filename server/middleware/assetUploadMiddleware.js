import crypto from 'crypto'
import fs from 'fs'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const PRODUCTS_ASSETS_ROOT = path.resolve(__dirname, '../../assets/products')

const ALLOWED_EXT = new Set(['.glb', '.svg', '.png', '.webp', '.jpg', '.jpeg'])

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const rawId = String(req.params?.id || '').replace(/[^a-fA-F0-9]/g, '')
    if (!rawId || rawId.length !== 24) {
      const err = new Error('Invalid product ID for asset upload')
      err.statusCode = 400
      return cb(err)
    }
    const ext = path.extname(file.originalname || '').toLowerCase()
    const sub = ext === '.glb' ? 'models' : ext === '.svg' ? 'blueprints' : 'renders'
    const dir = path.join(PRODUCTS_ASSETS_ROOT, rawId, sub)
    fs.mkdirSync(dir, { recursive: true })
    cb(null, dir)
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase()
    const safeExt = ALLOWED_EXT.has(ext) ? ext : '.bin'
    const stamp = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`
    const prefix = safeExt === '.glb' ? 'custom-model' : safeExt === '.svg' ? 'custom-blueprint' : 'custom-render'
    cb(null, `${prefix}-${stamp}${safeExt}`)
  }
})

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase()
  if (!ALLOWED_EXT.has(ext)) {
    const err = new Error('Only .glb 3D models and .svg, .png, .webp, .jpg blueprints/renders are allowed')
    err.statusCode = 400
    return cb(err)
  }
  cb(null, true)
}

export const assetUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max for 3D GLB assets
    files: 1
  }
})

/**
 * Verify binary glTF 2.0 (.glb) magic header ('glTF' = 0x46546C67) or clean SVG header
 * to block disguised executable/HTML uploads.
 */
export function validateUploadedAssetMagic(filePath, ext) {
  const fd = fs.openSync(filePath, 'r')
  try {
    const buf = Buffer.alloc(64)
    const bytesRead = fs.readSync(fd, buf, 0, 64, 0)
    if (ext === '.glb') {
      if (bytesRead < 12 || buf.readUInt32LE(0) !== 0x46546c67) {
        return { ok: false, reason: 'Invalid GLB binary header (missing glTF magic bytes)' }
      }
      const version = buf.readUInt32LE(4)
      if (version !== 2) {
        return { ok: false, reason: `Unsupported glTF version ${version}; expected glTF 2.0` }
      }
      return { ok: true }
    }
    if (ext === '.svg') {
      const full = fs.readFileSync(filePath, 'utf8')
      if (!full.includes('<svg')) return { ok: false, reason: 'Invalid SVG file (missing <svg root)' }
      if (/<script\b|javascript:|on\w+\s*=/i.test(full)) {
        return { ok: false, reason: 'SVG contains disallowed script or inline event handler' }
      }
      return { ok: true }
    }
    // PNG / WebP / JPEG magic bytes
    if (ext === '.png' && buf.slice(0, 4).toString('hex') !== '89504e47') {
      return { ok: false, reason: 'Invalid PNG magic header' }
    }
    if (ext === '.webp' && (buf.slice(0, 4).toString('ascii') !== 'RIFF' || buf.slice(8, 12).toString('ascii') !== 'WEBP')) {
      return { ok: false, reason: 'Invalid WebP magic header' }
    }
    if ((ext === '.jpg' || ext === '.jpeg') && buf[0] !== 0xff && buf[1] !== 0xd8) {
      return { ok: false, reason: 'Invalid JPEG magic header' }
    }
    return { ok: true }
  } finally {
    fs.closeSync(fd)
  }
}

export default assetUpload
