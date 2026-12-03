import { Router } from 'express';
import { body } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { couponLimiter } from '../middleware/rateLimiter.js';
import validate from '../middleware/validate.js';
import { validateCoupon } from '../controllers/couponController.js';

const router = Router();

router.post(
  '/coupons/validate',
  protect,
  couponLimiter,
  body('code')
    .customSanitizer((value) =>
      String(value || '')
        .trim()
        .toUpperCase(),
    )
    .matches(/^[A-Z0-9][A-Z0-9_-]{2,23}$/)
    .withMessage('Enter a valid coupon code'),
  validate,
  validateCoupon,
);

export default router;
