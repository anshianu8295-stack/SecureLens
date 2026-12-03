import { Router } from 'express';
import { body, param, query } from 'express-validator';
import * as categories from '../controllers/categoryController.js';
import * as products from '../controllers/productController.js';
import uploadProductImages from '../middleware/productImageUpload.js';
import { adminOnly } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();
router.use(adminOnly);

router.get(
  '/categories',
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('search').optional().isString().isLength({ max: 100 }),
  query('status').optional().isIn(['all', 'active', 'deleted']),
  validate,
  categories.listAdminCategories,
);
router.post(
  '/categories',
  body('name')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Category name must be 2-80 characters'),
  body('description').optional().isString().isLength({ max: 500 }),
  validate,
  categories.createCategory,
);
router.put(
  '/categories/:id',
  param('id').isMongoId(),
  body('name')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Category name must be 2-80 characters'),
  body('description').optional().isString().isLength({ max: 500 }),
  validate,
  categories.updateCategory,
);
router.delete('/categories/:id', param('id').isMongoId(), validate, categories.deleteCategory);
router.patch(
  '/categories/:id/restore',
  param('id').isMongoId(),
  validate,
  categories.restoreCategory,
);

router.get(
  '/products',
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('search').optional().isString().isLength({ max: 100 }),
  query('status').optional().isIn(['all', 'draft', 'published', 'deleted']),
  query('category').optional().isMongoId(),
  validate,
  products.listAdminProducts,
);
router.post(
  '/products/images',
  uploadProductImages.array('images', 8),
  products.uploadProductImages,
);

const productFields = [
  body('name')
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('Product name must be 3-120 characters'),
  body('sku').optional({ checkFalsy: true }).isString().trim().isLength({ max: 40 }),
  body('description')
    .trim()
    .isLength({ min: 10, max: 5000 })
    .withMessage('Description must be 10-5000 characters'),
  body('price')
    .isFloat({ gt: 0, max: 99999999.99 })
    .withMessage('Enter a valid product price')
    .toFloat(),
  body('compareAtPrice')
    .optional({ checkFalsy: true })
    .isFloat({ gt: 0, max: 99999999.99 })
    .withMessage('Enter a valid original price')
    .toFloat()
    .custom((value, { req }) => !value || Number(value) > Number(req.body.price))
    .withMessage('Original price must be greater than the selling price'),
  body('category').isMongoId().withMessage('Choose a valid category'),
  body('stock')
    .isInt({ min: 0, max: 999999 })
    .withMessage('Stock must be a whole number from 0 to 999999')
    .toInt(),
  body('status').isIn(['draft', 'published']).withMessage('Choose draft or published'),
  body('images').isArray({ min: 1, max: 8 }).withMessage('Add 1-8 product images'),
  body('images.*')
    .isString()
    .matches(/^\/uploads\/products\/[a-f\d-]+\.webp$/i)
    .withMessage('Product images must be uploaded first'),
  body('highlights').optional().isArray({ max: 8 }).withMessage('Add at most 8 highlights'),
  body('highlights.*').optional().isString().trim().isLength({ min: 2, max: 120 }),
];

router.post('/products', ...productFields, validate, products.createProduct);
router.put(
  '/products/:id',
  param('id').isMongoId(),
  ...productFields,
  validate,
  products.updateProduct,
);
router.delete('/products/:id', param('id').isMongoId(), validate, products.deleteProduct);
router.patch('/products/:id/restore', param('id').isMongoId(), validate, products.restoreProduct);

export default router;
