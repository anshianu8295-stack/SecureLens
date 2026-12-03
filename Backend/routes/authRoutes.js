import { Router } from 'express';
import { body } from 'express-validator';
import * as c from '../controllers/authController.js';
import validate from '../middleware/validate.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { loginLimiter, registerLimiter, otpLimiter } from '../middleware/rateLimiter.js';
import upload from '../middleware/upload.js';

const router = Router();

const email = body('email')
  .trim()
  .isEmail()
  .withMessage('Valid email required')
  .normalizeEmail({ gmail_remove_dots: false });

const phone = body('phone')
  .trim()
  .matches(/^[6-9]\d{9}$/)
  .withMessage('Enter a valid 10-digit mobile number');

const strongPassword = (field) =>
  body(field)
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be 8-72 characters')
    .matches(/[A-Z]/)
    .withMessage('Must contain an uppercase letter')
    .matches(/[a-z]/)
    .withMessage('Must contain a lowercase letter')
    .matches(/\d/)
    .withMessage('Must contain a number');

const otp = body('otp')
  .trim()
  .matches(/^\d{6}$/)
  .withMessage('OTP must be 6 digits');

// ---------- CUSTOMER ----------
router.post(
  '/register',
  registerLimiter,
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be 2-50 characters')
    .matches(/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u)
    .withMessage('Name can contain letters, spaces, apostrophes, periods, and hyphens'),
  email,
  phone,
  strongPassword('password'),
  body('confirmPassword')
    .custom((v, { req }) => v === req.body.password)
    .withMessage('Passwords do not match'),
  body('termsAccepted')
    .equals('true')
    .withMessage('Accept the Terms of Service and Privacy Policy to create an account'),
  validate,
  c.register,
);

router.post('/verify-otp', otpLimiter, email, otp, validate, c.verifyRegisterOtp);

router.post(
  '/resend-otp',
  otpLimiter,
  email,
  body('purpose').isIn(['register', 'reset']).withMessage('Invalid purpose'),
  validate,
  c.resendOtp,
);

router.post(
  '/login',
  loginLimiter,
  body('identifier')
    .trim()
    .custom((v) => /^\S+@\S+\.\S+$/.test(v) || /^[6-9]\d{9}$/.test(v))
    .withMessage('Enter a valid email or 10-digit mobile number'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
  c.login,
);

router.post('/logout', c.logout);

router.get('/google-config', c.googleConfig);
router.post(
  '/google',
  loginLimiter,
  body('credential')
    .isString()
    .isLength({ min: 100, max: 10000 })
    .withMessage('A valid Google credential is required'),
  body('remember').optional().isBoolean().withMessage('Remember must be true or false'),
  validate,
  c.googleLogin,
);

router.get('/me', protect, c.me);

router.put(
  '/change-password',
  protect,
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  strongPassword('newPassword'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Passwords do not match'),
  validate,
  c.changePassword,
);
router.post(
  '/email-change/request',
  protect,
  otpLimiter,
  body('newEmail')
    .trim()
    .isEmail()
    .withMessage('Enter a valid email')
    .normalizeEmail({ gmail_remove_dots: false }),
  validate,
  c.requestEmailChange,
);

router.post(
  '/email-change/verify',
  protect,
  otpLimiter,
  body('newEmail')
    .trim()
    .isEmail()
    .withMessage('Enter a valid email')
    .normalizeEmail({ gmail_remove_dots: false }),
  otp,
  validate,
  c.verifyEmailChange,
);

router.post('/profile/image', protect, upload.single('image'), c.uploadProfileImage);

router.put(
  '/profile',
  protect,
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  phone,
  body('company').optional().trim().isLength({ max: 100 }),
  validate,
  c.updateProfile,
);

router.post('/forgot-password', otpLimiter, email, validate, c.forgotPassword);
router.post(
  '/reset-password',
  otpLimiter,
  email,
  otp,
  strongPassword('newPassword'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Passwords do not match'),
  validate,
  c.resetPassword,
);

// ---------- ADMIN ----------
router.post(
  '/admin/login',
  loginLimiter,
  email,
  body('password').notEmpty().withMessage('Password is required'),
  validate,
  c.adminLogin,
);
router.post('/admin/logout', c.adminLogout);
router.get('/admin/me', adminOnly, c.me);

export default router;
