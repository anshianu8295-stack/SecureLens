import { Router } from 'express';
import { query } from 'express-validator';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { getMyWallet } from '../controllers/walletController.js';

const router = Router();
router.get(
  '/',
  protect,
  query('page').optional().isInt({ min: 1, max: 100000 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  validate,
  getMyWallet,
);

export default router;
