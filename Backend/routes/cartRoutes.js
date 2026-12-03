import { Router } from 'express';
import { body, param } from 'express-validator';
import * as c from '../controllers/cartController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/cart', c.getCart);
router.post(
  '/cart/items',
  body('productId').isMongoId().withMessage('Valid product ID required'),
  body('quantity')
    .optional()
    .isInt({ min: 1, max: 10 })
    .withMessage('Quantity must be from 1 to 10'),
  validate,
  c.addCartItem,
);
router.patch(
  '/cart/items/:productId',
  param('productId').isMongoId().withMessage('Invalid product ID'),
  body('quantity').isInt({ min: 1, max: 10 }).withMessage('Quantity must be from 1 to 10'),
  body('acceptPrice')
    .optional()
    .isBoolean()
    .withMessage('acceptPrice must be true or false')
    .toBoolean(),
  validate,
  c.setCartItemQuantity,
);
router.delete('/cart/items/:productId', param('productId').isMongoId(), validate, c.removeCartItem);
router.post('/cart/checkout/validate', c.validateCheckout);

router.get('/wishlist', c.getWishlist);
router.post(
  '/wishlist/items',
  body('productId').isMongoId().withMessage('Valid product ID required'),
  validate,
  c.addWishlistItem,
);
router.delete(
  '/wishlist/items/:productId',
  param('productId').isMongoId(),
  validate,
  c.removeWishlistItem,
);

export default router;
