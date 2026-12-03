import { Router } from 'express';
import { param, query } from 'express-validator';
import * as categories from '../controllers/categoryController.js';
import * as products from '../controllers/productController.js';
import validate from '../middleware/validate.js';

const router = Router();

router.get('/categories', categories.listPublicCategories);
router.get(
  '/products',
  query('page').optional().isInt({ min: 1, max: 100000 }),
  query('limit').optional().isInt({ min: 1, max: 48 }),
  query('search').optional().isString().isLength({ max: 100 }),
  query('sort').optional().isIn(['newest', 'price-asc', 'price-desc', 'name-asc', 'name-desc']),
  validate,
  products.listProducts,
);
router.get('/products/:id', param('id').isMongoId(), validate, products.getProduct);

export default router;
