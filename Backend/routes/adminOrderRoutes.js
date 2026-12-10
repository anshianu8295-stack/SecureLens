import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { adminOnly } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as orders from '../controllers/adminOrderController.js';
import { exportAdminOrders } from '../controllers/adminOrderExportController.js';

const router = Router();
router.use(adminOnly);

router.get(
  '/export/:format',
  param('format').isIn(['pdf', 'xlsx']),
  query('search').optional().isString().isLength({ max: 100 }),
  query('status')
    .optional()
    .isIn(['all', 'pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled']),
  query('paymentStatus')
    .optional()
    .isIn([
      'all',
      'cod_due',
      'pending',
      'failed',
      'paid',
      'refund_pending',
      'refund_failed',
      'refunded',
    ]),
  query('method').optional().isIn(['all', 'cod', 'razorpay']),
  query('returnStatus')
    .optional()
    .isIn(['all', 'none', 'requested', 'accepted', 'rejected', 'processing', 'completed']),
  query('sort').optional().isIn(['newest', 'oldest', 'amount_high', 'amount_low']),
  validate,
  exportAdminOrders,
);

router.get(
  '/',
  query('page').optional().isInt({ min: 1, max: 100000 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('search').optional().isString().isLength({ max: 100 }),
  query('status')
    .optional()
    .isIn(['all', 'pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled']),
  query('paymentStatus')
    .optional()
    .isIn([
      'all',
      'cod_due',
      'pending',
      'failed',
      'paid',
      'refund_pending',
      'refund_failed',
      'refunded',
    ]),
  query('method').optional().isIn(['all', 'cod', 'razorpay']),
  query('returnStatus')
    .optional()
    .isIn(['all', 'none', 'requested', 'accepted', 'rejected', 'processing', 'completed']),
  query('sort').optional().isIn(['newest', 'oldest', 'amount_high', 'amount_low']),
  validate,
  orders.listAdminOrders,
);
router.get('/:id', param('id').isMongoId(), validate, orders.getAdminOrder);
router.post(
  '/:id/payment/reconcile',
  param('id').isMongoId(),
  validate,
  orders.reconcileAdminPayment,
);
router.patch(
  '/:id/status',
  param('id').isMongoId(),
  body('status').isIn(['shipped', 'out_for_delivery', 'delivered']),
  body('note').optional().isString().isLength({ max: 500 }),
  validate,
  orders.updateAdminOrderStatus,
);
router.post(
  '/:id/cancel',
  param('id').isMongoId(),
  body('reason').optional().isString().isLength({ max: 300 }),
  validate,
  orders.cancelAdminOrder,
);
router.patch(
  '/:id/return/review',
  param('id').isMongoId(),
  body('decision').isIn(['accepted', 'rejected']),
  body('note').optional().isString().isLength({ max: 500 }),
  validate,
  orders.reviewReturnRequest,
);
router.post(
  '/:id/return/complete',
  param('id').isMongoId(),
  body('reason').optional().isString().isLength({ max: 300 }),
  body('confirmCashRefund').optional().isBoolean().toBoolean(),
  validate,
  orders.completeReturn,
);
router.post(
  '/:id/refund/retry',
  param('id').isMongoId(),
  body('reason').optional().isString().isLength({ max: 300 }),
  validate,
  orders.retryRefund,
);

export default router;
