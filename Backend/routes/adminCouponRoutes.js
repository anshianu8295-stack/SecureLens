import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { adminOnly } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as coupons from '../controllers/adminCouponController.js';

const router = Router();
router.use(adminOnly);

router.get(
  '/coupons',
  query('page').optional().isInt({ min: 1, max: 100000 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('search').optional().isString().isLength({ max: 100 }),
  query('status').optional().isIn(['all', 'active', 'inactive', 'scheduled', 'expired', 'deleted']),
  validate,
  coupons.listCoupons,
);

const couponFields = [
  body('code')
    .customSanitizer((value) =>
      String(value || '')
        .trim()
        .toUpperCase(),
    )
    .matches(/^[A-Z0-9][A-Z0-9_-]{2,23}$/)
    .withMessage('Code must be 3-24 letters, numbers, hyphens, or underscores'),
  body('discountType')
    .isIn(['percentage', 'fixed'])
    .withMessage('Choose a percentage or fixed discount'),
  body('discountValue')
    .isFloat({ gt: 0, max: 99999999.99 })
    .toFloat()
    .withMessage('Enter a valid discount value'),
  body('minimumOrderAmount').optional().isFloat({ min: 0, max: 99999999.99 }).toFloat(),
  body('maximumDiscountAmount')
    .optional({ values: 'falsy' })
    .isFloat({ gt: 0, max: 99999999.99 })
    .toFloat(),
  body('startsAt').isISO8601().toDate().withMessage('Choose a valid start date'),
  body('expiresAt').isISO8601().toDate().withMessage('Choose a valid expiry date'),
  body('isActive').optional().isBoolean().toBoolean(),
  body('discountValue')
    .custom((value, { req }) => req.body.discountType !== 'percentage' || Number(value) <= 100)
    .withMessage('Percentage discount cannot exceed 100%'),
  body('maximumDiscountAmount')
    .custom((value, { req }) => !value || req.body.discountType === 'percentage')
    .withMessage('Maximum discount is only used for percentage coupons'),
  body('expiresAt')
    .custom((value, { req }) => new Date(value) > new Date(req.body.startsAt))
    .withMessage('Expiry date must be after the start date'),
];

router.post('/coupons', ...couponFields, validate, coupons.createCoupon);
router.put(
  '/coupons/:id',
  param('id').isMongoId(),
  ...couponFields,
  validate,
  coupons.updateCoupon,
);
router.patch(
  '/coupons/:id/status',
  param('id').isMongoId(),
  body('isActive').isBoolean().toBoolean(),
  validate,
  coupons.setCouponStatus,
);
router.delete('/coupons/:id', param('id').isMongoId(), validate, coupons.deleteCoupon);
router.patch('/coupons/:id/restore', param('id').isMongoId(), validate, coupons.restoreCoupon);

export default router;
