import express from 'express'
import rateLimit from 'express-rate-limit'
import { body, validationResult } from 'express-validator'

import {
  adminLogin,
  deleteAccount,
  forgotPassword,
  getProfile,
  getSession,
  login,
  logout,
  register,
  resetPassword,
  updateProfile,
  verifyEmail
} from '../controllers/authController.js'

import { protect } from '../middleware/authMiddleware.js'

const router = express.Router()

const validate = (req, res, next) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg })
  }
  next()
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 500 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts, please try again shortly.' }
})

// Register
router.post(
  '/register',
  authLimiter,
  [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
  ],
  validate,
  register
)

// User Login
router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  validate,
  login
)

// Admin Login
router.post(
  '/admin/login',
  authLimiter,
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  validate,
  adminLogin
)

// Logout
router.post('/logout', logout)

// Verify Email
router.get('/verify/:token', verifyEmail)

// Forgot Password
router.post(
  '/forgot-password',
  authLimiter,
  [body('email').isEmail().withMessage('Valid email is required')],
  validate,
  forgotPassword
)

// Reset Password
router.post(
  '/reset-password/:token',
  authLimiter,
  [body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')],
  validate,
  resetPassword
)

// Session check (non-throwing for anonymous storefront visitors)
router.get('/session', getSession)

// Profile (strictly protected -> 401 when unauthenticated)
router.get('/profile', protect, getProfile)
router.put('/profile', protect, updateProfile)
router.delete('/profile', protect, deleteAccount)

export default router
