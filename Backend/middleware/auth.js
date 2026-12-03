import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const DAY = 24 * 60 * 60 * 1000;

export const signToken = (res, user, remember = false) => {
  const days = remember ? 30 : 7;
  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: `${days}d`,
  });
  res.cookie(user.role === 'admin' ? 'adminToken' : 'token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: days * DAY,
  });
};

const protectBy = (cookieName, role) =>
  asyncHandler(async (req, res, next) => {
    const token = req.cookies[cookieName];
    if (!token) throw new ApiError(401, 'Not authenticated');

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      throw new ApiError(401, 'Invalid or expired token');
    }

    const user = await User.findById(decoded.id);
    if (!user) throw new ApiError(401, 'User no longer exists');
    if (user.role !== role) throw new ApiError(403, 'Forbidden');
    if (user.isBlocked) throw new ApiError(403, 'Your account has been blocked');

    req.user = user;
    next();
  });

export const protect = protectBy('token', 'user'); // customer routes
export const adminOnly = protectBy('adminToken', 'admin'); // admin routes
