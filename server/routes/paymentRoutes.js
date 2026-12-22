import express from 'express'
import { createOrder, verifyPayment, cancelPayment } from '../controllers/paymentController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/create-order', protect, createOrder)
router.post('/cancel', protect, cancelPayment)
router.post('/verify', protect, verifyPayment)

export default router