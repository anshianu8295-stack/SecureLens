import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/admin/users?page=1&limit=10&search=ajith&status=all|active|blocked
export const listUsers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const search = String(req.query.search || '').trim();
  const status = req.query.status;

  const filter = { role: 'user' };

  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  if (status === 'blocked') filter.isBlocked = true;
  if (status === 'active') filter.isBlocked = false;

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [users, total, totalCustomers, blockedCount, newThisMonth] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 }) // latest registered first
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'user', isBlocked: true }),
    User.countDocuments({ role: 'user', createdAt: { $gte: monthStart } }),
  ]);

  res.json({
    success: true,
    users,
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
    stats: { totalCustomers, blockedCount, newThisMonth },
  });
});

// PATCH /api/admin/users/:id/status   body: { "isBlocked": true }
export const setBlockStatus = asyncHandler(async (req, res) => {
  const { isBlocked } = req.body;
  if (typeof isBlocked !== 'boolean') throw new ApiError(400, 'isBlocked must be true or false');

  const user = await User.findOne({ _id: req.params.id, role: 'user' });
  if (!user) throw new ApiError(404, 'User not found');

  user.isBlocked = isBlocked;
  await user.save();

  res.json({
    success: true,
    message: isBlocked ? 'User blocked' : 'User unblocked',
    user,
  });
});
