import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import { sendMail } from '../utils/emailUtil.js'
import { signToken, verifyToken } from '../utils/tokenUtil.js'

const cookieOptions = (req) => {
  const isHttps = Boolean(
    req?.secure ||
      String(req?.headers?.['x-forwarded-proto'] || '').split(',')[0].trim() === 'https' ||
      process.env.COOKIE_SECURE === 'true'
  )
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && isHttps,
    sameSite: 'lax'
  }
}

const createTokenCookie = (req, res, user) => {
  const token = signToken({ id: user._id, role: user.role })
  res.cookie('token', token, { ...cookieOptions(req), maxAge: 7 * 24 * 60 * 60 * 1000 })
  res.locals.token = token
  return token
}

const ALLOWED_PROFILE_FIELDS = [
  'firstName', 'lastName', 'username', 'phone', 'dob', 'gender',
  'country', 'state', 'city', 'pincode', 'address', 'apartment',
  'avatar', 'addresses'
]

export const register = asyncHandler(async (req, res) => {
  const { email, password, firstName, lastName, phone } = req.body
  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ message: 'Missing required fields' })
  }
  const normalizedEmail = String(email).trim().toLowerCase()
  const existing = await User.findOne({ email: normalizedEmail })
  if (existing) return res.status(400).json({ message: 'Email already in use' })

  const hashed = await bcrypt.hash(String(password), 12)
  const verificationToken = crypto.randomBytes(24).toString('hex')

  const user = await User.create({
    firstName: String(firstName).trim(),
    lastName: String(lastName).trim(),
    email: normalizedEmail,
    phone: typeof phone === 'string' ? phone.trim() : undefined,
    password: hashed,
    role: 'user',
    verificationToken,
    emailVerified: true
  })

  await sendMail({
    to: user.email,
    subject: 'Welcome to Aurelia Market',
    html: `<p>Welcome, ${user.firstName}! Your account is ready.</p>`
  })

  const token = createTokenCookie(req, res, user)
  res.status(201).json({
    token,
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      emailVerified: user.emailVerified,
      role: user.role
    }
  })
})

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body
  const normalizedEmail = String(email || '').trim().toLowerCase()
  const user = await User.findOne({ email: normalizedEmail })

  if (!user || user.blocked) {
    return res.status(user?.blocked ? 403 : 401).json({
      message: user?.blocked ? 'Account blocked' : 'Invalid credentials'
    })
  }

  const isMatch = await bcrypt.compare(String(password || ''), user.password)
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid credentials' })
  }

  const token = createTokenCookie(req, res, user)
  res.json({
    token,
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      emailVerified: user.emailVerified,
      role: user.role
    }
  })
})

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body
  const normalizedEmail = String(email || '').trim().toLowerCase()
  const user = await User.findOne({ email: normalizedEmail })

  if (!user || user.blocked) {
    return res.status(user?.blocked ? 403 : 401).json({
      message: user?.blocked ? 'Account blocked' : 'Invalid credentials'
    })
  }

  const isMatch = await bcrypt.compare(String(password || ''), user.password)
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid credentials' })
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Admin only.' })
  }

  const token = createTokenCookie(req, res, user)
  res.json({
    token,
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role
    }
  })
})

export const logout = (req, res) => {
  res.clearCookie('token', cookieOptions(req)).json({ message: 'Logged out' })
}

export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.params
  const user = await User.findOne({ verificationToken: String(token) })
  if (!user) return res.status(400).json({ message: 'Invalid link' })
  user.emailVerified = true
  user.verificationToken = undefined
  await user.save()
  res.json({ message: 'Email verified' })
})

export const forgotPassword = asyncHandler(async (req, res) => {
  const normalizedEmail = String(req.body.email || '').trim().toLowerCase()
  const user = await User.findOne({ email: normalizedEmail })
  if (!user) {
    // Generic message prevents account enumeration
    return res.json({ message: 'If an account with that email exists, a reset link has been sent.' })
  }
  const resetToken = crypto.randomBytes(24).toString('hex')
  user.resetToken = resetToken
  user.resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000)
  await user.save()
  const clientUrl = (process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173').replace(/\/+$/, '')
  await sendMail({
    to: user.email,
    subject: 'Password Reset Request',
    html: `<p>Reset your password:</p><a href="${clientUrl}/reset-password/${resetToken}">${clientUrl}/reset-password/${resetToken}</a>`
  })
  res.json({ message: 'If an account with that email exists, a reset link has been sent.' })
})

export const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params
  const { password } = req.body
  const user = await User.findOne({ resetToken: String(token), resetTokenExpiry: { $gt: Date.now() } })
  if (!user) return res.status(400).json({ message: 'Invalid or expired token' })
  user.password = await bcrypt.hash(String(password), 12)
  user.resetToken = undefined
  user.resetTokenExpiry = undefined
  await user.save()
  createTokenCookie(req, res, user)
  res.json({ message: 'Password reset' })
})

export const getSession = asyncHandler(async (req, res) => {
  const token =
    req.cookies?.token ||
    (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : null)
  if (!token) {
    return res.json({ authenticated: false, user: null })
  }
  try {
    const decoded = verifyToken(token)
    const user = await User.findById(decoded.id).select('-password')
    if (!user || user.blocked) {
      return res.json({ authenticated: false, user: null })
    }
    return res.json({ authenticated: true, user })
  } catch {
    return res.json({ authenticated: false, user: null })
  }
})

export const getProfile = asyncHandler(async (req, res) => {
  const { user } = req
  res.json({
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      addresses: user.addresses,
      payments: user.payments,
      emailVerified: user.emailVerified,
      role: user.role
    }
  })
})

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {}
  for (const field of ALLOWED_PROFILE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      updates[field] = req.body[field]
    }
  }
  if (req.body.password) {
    if (String(req.body.password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }
    updates.password = await bcrypt.hash(String(req.body.password), 12)
  }
  const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { returnDocument: 'after' })
  if (!user) return res.status(404).json({ message: 'User not found' })
  res.json({
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      addresses: user.addresses,
      payments: user.payments,
      emailVerified: user.emailVerified,
      role: user.role
    }
  })
})

export const deleteAccount = asyncHandler(async (req, res) => {
  await User.findByIdAndDelete(req.user._id)
  res.clearCookie('token', cookieOptions()).json({ message: 'Account deleted' })
})
