import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { reviewLimiter } from '../middleware/rateLimiter.js';
import validate from '../middleware/validate.js';
import * as reviews from '../controllers/reviewController.js';

const router = Router();

router.get(
  '/reviews',
  query('page').optional().isInt({ min: 1, max: 100000 }),
  query('limit').optional().isInt({ min: 1, max: 24 }),
  query('productId').optional().isMongoId(),
  query('rating').optional().isInt({ min: 1, max: 5 }),
  query('sort').optional().isIn(['newest', 'oldest', 'highest', 'lowest']),
  query('search').optional().isString().isLength({ max: 100 }),
  validate,
  reviews.listReviews,
);

router.post(
  '/products/:id/reviews',
  protect,
  reviewLimiter,
  param('id').isMongoId(),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Choose a rating from 1 to 5 stars'),
  body('title').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),
  body('comment')
    .trim()
    .isLength({ min: 10, max: 1200 })
    .withMessage('Review must be between 10 and 1,200 characters'),
  validate,
  reviews.createReview,
);

export default router;
