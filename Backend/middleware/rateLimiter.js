import rateLimit from 'express-rate-limit';

const make = (windowMin, limit, message) =>
  rateLimit({
    windowMs: windowMin * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ success: false, message }),
  });

export const loginLimiter = make(15, 10, 'Too many login attempts. Try again after 15 minutes');
export const registerLimiter = make(60, 10, 'Too many registration attempts. Try again later');
export const otpLimiter = make(15, 10, 'Too many OTP requests. Try again later');
export const reviewLimiter = make(60, 10, 'Too many reviews submitted. Try again later');
export const contactLimiter = make(15, 5, 'Too many contact requests. Please try again later');
export const couponLimiter = make(15, 10, 'Too many coupon attempts. Please try again later');
