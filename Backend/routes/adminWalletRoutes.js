import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { adminOnly } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  creditCustomerWallet,
  creditOrderRefundToWallet,
  findCustomerWallet,
} from '../controllers/walletController.js';

const router = Router();
router.use(adminOnly);
router.get(
  '/customer',
  query('email').isEmail().normalizeEmail({ gmail_remove_dots: false }),
  validate,
  findCustomerWallet,
);
router.post(
  '/credit',
  body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }),
  body('amount').isFloat({ gt: 0, max: 99999999.99 }).toFloat(),
  body('reason').trim().isLength({ min: 5, max: 300 }),
  body('idempotencyKey').isUUID(),
  validate,
  creditCustomerWallet,
);
router.post(
  '/orders/:id/return-refund',
  param('id').isMongoId(),
  body('reason').optional().isString().isLength({ max: 300 }),
  validate,
  creditOrderRefundToWallet,
);

export default router;
