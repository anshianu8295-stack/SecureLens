import { Router } from 'express';
import { body } from 'express-validator';
import { contactLimiter } from '../middleware/rateLimiter.js';
import validate from '../middleware/validate.js';
import { submitContactMessage } from '../controllers/contactController.js';

const router = Router();

router.post(
  '/contact',
  contactLimiter,
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Enter a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('topic')
    .isIn(['product', 'order', 'payment', 'returns', 'technical', 'other'])
    .withMessage('Choose a valid contact topic'),
  body('orderNumber')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 40 })
    .withMessage('Order number must be 40 characters or fewer'),
  body('message')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Message must be 10-2,000 characters'),
  validate,
  submitContactMessage,
);

export default router;
