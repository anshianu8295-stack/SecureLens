import { Router } from 'express';
import { body, param } from 'express-validator';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as c from '../controllers/addressController.js';

const router = Router();

const addressFields = [
  body('label')
    .optional({ checkFalsy: true })
    .isIn(['Home', 'Office', 'Warehouse'])
    .withMessage('Label must be Home, Office, or Warehouse'),
  body('fullName').trim().isLength({ min: 2, max: 80 }),
  body('company').optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
  body('phone')
    .trim()
    .matches(/^[6-9]\d{9}$/),
  body('line1').trim().isLength({ min: 3, max: 150 }),
  body('line2').optional({ checkFalsy: true }).trim().isLength({ max: 150 }),
  body('landmark').optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
  body('city').trim().isLength({ min: 2, max: 80 }),
  body('state').trim().isLength({ min: 2, max: 80 }),
  body('pincode')
    .trim()
    .matches(/^[1-9]\d{5}$/)
    .withMessage('Enter a valid 6-digit Indian PIN code'),
  body('isDefault').optional().isBoolean().toBoolean(),
];

router.get('/', protect, c.listAddresses);

router.post('/', protect, ...addressFields, validate, c.addAddress);

router.put(
  '/:id',
  protect,
  param('id').isMongoId().withMessage('Invalid address ID'),
  ...addressFields,
  validate,
  c.updateAddress,
);

router.delete(
  '/:id',
  protect,
  param('id').isMongoId().withMessage('Invalid address ID'),
  validate,
  c.deleteAddress,
);

router.patch(
  '/:id/default',
  protect,
  param('id').isMongoId().withMessage('Invalid address ID'),
  validate,
  c.setDefaultAddress,
);

export default router;
