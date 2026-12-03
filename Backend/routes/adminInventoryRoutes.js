import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { adminOnly } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as inventory from '../controllers/adminInventoryController.js';

const router = Router();
router.use(adminOnly);

router.get(
  '/',
  query('page').optional().isInt({ min: 1, max: 100000 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('search').optional().isString().isLength({ max: 100 }),
  query('sort').optional().isIn(['newest', 'name_asc', 'name_desc', 'stock_low', 'stock_high']),
  query('deleted').optional().isBoolean(),
  query('category').optional().isMongoId(),
  validate,
  inventory.listInventory,
);
router.patch(
  '/:productId/stock',
  param('productId').isMongoId(),
  body('stock').isInt({ min: 0, max: 999999 }).toInt(),
  body('reason')
    .trim()
    .isLength({ min: 5, max: 300 })
    .withMessage('Enter a stock adjustment reason (5-300 characters)'),
  body('idempotencyKey').isUUID(),
  validate,
  inventory.adjustProductStock,
);
router.get(
  '/:productId/history',
  param('productId').isMongoId(),
  query('page').optional().isInt({ min: 1 }),
  validate,
  inventory.inventoryHistory,
);

export default router;
