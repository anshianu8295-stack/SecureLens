import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as c from '../controllers/orderController.js';

const router = Router();
router.use(protect);

router.get('/payment-options', c.paymentOptions);

router.get(
  '/',
  query('page').optional().isInt({ min: 1, max: 100000 }),
  query('limit').optional().isInt({ min: 1, max: 20 }),
  query('search').optional().isString().isLength({ max: 80 }),
  validate,
  c.listOrders,
);

router.post(
  '/',
  body('addressId').isMongoId().withMessage('Choose a valid delivery address'),
  body('paymentMethod')
    .isIn(['cod', 'razorpay', 'wallet'])
    .withMessage('Choose a valid payment method'),
  body('idempotencyKey').isUUID(),
  body('couponCode')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[A-Za-z0-9][A-Za-z0-9_-]{2,23}$/)
    .withMessage('Enter a valid coupon code'),
  validate,
  c.createOrder,
);

router.get('/:id/invoice', param('id').isMongoId(), validate, c.downloadInvoice);
router.post('/:id/payment/retry', param('id').isMongoId(), validate, c.retryPayment);
router.post(
  '/:id/payment/verify',
  param('id').isMongoId(),
  body('razorpay_order_id').isString().isLength({ min: 6, max: 80 }),
  body('razorpay_payment_id').isString().isLength({ min: 6, max: 80 }),
  body('razorpay_signature').isHexadecimal().isLength({ min: 64, max: 64 }),
  validate,
  c.verifyPayment,
);
router.post(
  '/:id/payment/failure',
  param('id').isMongoId(),
  body('razorpayOrderId').isString().isLength({ min: 6, max: 80 }),
  body('reason').optional().isString().isLength({ max: 200 }),
  validate,
  c.markPaymentFailure,
);
router.patch(
  '/:id/cancel',
  param('id').isMongoId(),
  body('reason').optional().isString().isLength({ max: 300 }),
  validate,
  c.cancelOrder,
);
router.post(
  '/:id/return',
  param('id').isMongoId(),
  body('reason')
    .trim()
    .isLength({ min: 5, max: 500 })
    .withMessage('Return reason must be between 5 and 500 characters'),
  validate,
  c.requestReturn,
);
router.get('/:id', param('id').isMongoId(), validate, c.getOrder);

export default router;
