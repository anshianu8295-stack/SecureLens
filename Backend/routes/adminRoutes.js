import { Router } from 'express';
import { adminOnly } from '../middleware/auth.js';
import { listUsers, setBlockStatus } from '../controllers/adminController.js';

const router = Router();

router.use(adminOnly); // ee file-ile ellaa route-um admin-nu mathram

router.get('/users', listUsers);
router.patch('/users/:id/status', setBlockStatus);

export default router;
