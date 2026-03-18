import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import {
  createOrder,
  verifyPayment,
  refundPayment,
} from '../controllers/paymentController.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/create-order', createOrder);
router.post('/verify', verifyPayment);
router.post('/refund', refundPayment);

export default router;
