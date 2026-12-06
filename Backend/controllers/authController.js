import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { OAuth2Client } from 'google-auth-library';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import User from '../models/User.js';
import Otp from '../models/Otp.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { issueOtp, checkOtp } from '../utils/otp.js';
import { signToken } from '../middleware/auth.js';

const googleClient = new OAuth2Client();
const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../uploads');

const safe = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  company: u.company,
  role: u.role,
  profileImage: u.profileImage,
});

// STEP 1: register -> OTP ayakkunnu (user ippo create aakilla)
export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;

  if (await User.findOne({ email })) throw new ApiError(409, 'Email already registered');
  if (await User.findOne({ phone })) throw new ApiError(409, 'Mobile number already registered');

  const hashed = await bcrypt.hash(password, 12);
  const timers = await issueOtp(email, 'register', { name, phone, password: hashed });
  res.json({ success: true, message: 'OTP sent to your email', ...timers });
});

// STEP 2: OTP correct aanenkil user create cheyyunnu
export const verifyRegisterOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const data = await checkOtp(email, 'register', otp);
  const user = await User.create({
    email,
    name: data.name,
    phone: data.phone,
    password: data.password,
  });
  signToken(res, user);
  res.status(201).json({ success: true, message: 'Registration successful', user: safe(user) });
});

export const resendOtp = asyncHandler(async (req, res) => {
  const { email, purpose } = req.body;
  const rec = await Otp.findOne({ email, purpose });

  if (!rec) {
    if (purpose === 'reset') {
      return res.json({
        success: true,
        message: 'If the email exists, an OTP has been sent',
        expiresIn: 60,
        resendIn: 30,
      });
    }
    throw new ApiError(400, 'No pending request. Please start again');
  }
  const timers = await issueOtp(email, purpose, rec.payload);
  res.json({ success: true, message: 'OTP resent', ...timers });
});

// Email allenkil mobile number kondu login
export const login = asyncHandler(async (req, res) => {
  const { identifier, password, remember } = req.body;
  const id = identifier.trim().toLowerCase();

  const user = await User.findOne({
    role: 'user',
    $or: [{ email: id }, { phone: id }],
  }).select('+password');

  if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
    throw new ApiError(401, 'Invalid email/mobile or password');
  }
  if (user.isBlocked) throw new ApiError(403, 'Your account has been blocked');

  signToken(res, user, !!remember);
  res.json({ success: true, user: safe(user) });
});

export const googleConfig = (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, clientId: process.env.GOOGLE_CLIENT_ID || '' });
};

export const googleLogin = asyncHandler(async (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new ApiError(503, 'Google sign-in is not configured yet');

  const { credential, remember } = req.body;
  if (typeof credential !== 'string' || credential.length < 100 || credential.length > 10000) {
    throw new ApiError(400, 'A valid Google credential is required');
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, 'Google sign-in could not be verified. Please try again');
  }

  const googleId = payload?.sub;
  const email = String(payload?.email || '')
    .trim()
    .toLowerCase();
  if (!googleId || !email || payload.email_verified !== true) {
    throw new ApiError(401, 'Use a Google account with a verified email address');
  }

  let user = await User.findOne({ googleId }).select('+googleId');
  if (!user) {
    user = await User.findOne({ email }).select('+googleId');

    if (user?.role === 'admin') {
      throw new ApiError(403, 'Admin accounts must use the admin sign-in page');
    }

    if (user) {
      if (user.googleId && user.googleId !== googleId) {
        throw new ApiError(409, 'This account is linked to a different Google account');
      }
      user.googleId = googleId;
      if (!user.profileImage && /^https:\/\//.test(payload.picture || '')) {
        user.profileImage = payload.picture;
      }
      await user.save();
    } else {
      const name =
        String(payload.name || email.split('@')[0])
          .trim()
          .slice(0, 50) || 'SecureLens customer';
      const profileImage = /^https:\/\//.test(payload.picture || '') ? payload.picture : '';
      try {
        user = await User.create({ name, email, googleId, profileImage });
      } catch (error) {
        // Recover a simultaneous first sign-in for the same verified Google account.
        if (error.code !== 11000) throw error;
        user = await User.findOne({ $or: [{ googleId }, { email }] }).select('+googleId');
        if (!user) throw error;
        if (user.role === 'admin')
          throw new ApiError(403, 'Admin accounts must use the admin sign-in page');
        if (user.googleId && user.googleId !== googleId) {
          throw new ApiError(409, 'This account is linked to a different Google account');
        }
        if (!user.googleId) {
          user.googleId = googleId;
          if (!user.profileImage && profileImage) user.profileImage = profileImage;
          await user.save();
        }
      }
    }
  }

  if (user.role !== 'user')
    throw new ApiError(403, 'Admin accounts must use the admin sign-in page');
  if (user.isBlocked) throw new ApiError(403, 'Your account has been blocked');

  signToken(res, user, remember === true);
  res.json({ success: true, user: safe(user) });
});

export const logout = (req, res) => {
  res.clearCookie('token', { httpOnly: true, sameSite: 'lax' });
  res.json({ success: true, message: 'Logged out' });
};

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email, role: 'user' });
  if (user) await issueOtp(email, 'reset');
  res.json({
    success: true,
    message: 'If the email exists, an OTP has been sent',
    expiresIn: 60,
    resendIn: 30,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  await checkOtp(email, 'reset', otp);

  const user = await User.findOne({ email, role: 'user' });
  if (!user) throw new ApiError(400, 'Invalid request');

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ success: true, message: 'Password reset successful. Please login' });
});

export const me = (req, res) => res.json({ success: true, user: safe(req.user) });
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, company } = req.body;

  const phoneExists = await User.findOne({
    phone,
    _id: { $ne: req.user._id },
  });

  if (phoneExists) {
    throw new ApiError(409, 'Mobile number already registered');
  }

  req.user.name = name;
  req.user.phone = phone;
  req.user.company = company || '';

  await req.user.save();

  res.json({
    success: true,
    message: 'Profile updated',
    user: safe(req.user),
  });
});
export const uploadProfileImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please choose an image');
  }

  const filename = `${crypto.randomUUID()}.webp`;
  const imagePath = path.join(uploadDirectory, filename);
  await fs.mkdir(uploadDirectory, { recursive: true });

  try {
    await sharp(req.file.buffer)
      .rotate()
      .resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(imagePath);
  } catch (error) {
    await fs.rm(imagePath, { force: true });
    throw new ApiError(400, 'The uploaded file is not a valid supported image');
  }

  req.user.profileImage = `/uploads/${filename}`;
  try {
    await req.user.save();
  } catch (error) {
    await fs.rm(imagePath, { force: true });
    throw error;
  }

  res.json({
    success: true,
    message: 'Profile image updated',
    user: safe(req.user),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (!user.password) {
    throw new ApiError(
      400,
      'Use Forgot Password to create a password for this Google account first',
    );
  }

  const passwordMatches = await bcrypt.compare(currentPassword, user.password);

  if (!passwordMatches) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
});

export const requestEmailChange = asyncHandler(async (req, res) => {
  const { newEmail } = req.body;

  if (newEmail.toLowerCase() === req.user.email.toLowerCase()) {
    throw new ApiError(400, 'Enter a different email address');
  }

  const emailExists = await User.findOne({
    email: newEmail,
    _id: { $ne: req.user._id },
  });

  if (emailExists) {
    throw new ApiError(409, 'Email already registered');
  }

  const timers = await issueOtp(newEmail, 'email-change', {
    userId: String(req.user._id),
  });

  res.json({
    success: true,
    message: 'Verification OTP sent to the new email',
    ...timers,
  });
});

export const verifyEmailChange = asyncHandler(async (req, res) => {
  const { newEmail, otp } = req.body;

  const otpRequest = await Otp.findOne({
    email: newEmail,
    purpose: 'email-change',
  });

  if (!otpRequest) {
    throw new ApiError(400, 'Email change request not found or expired');
  }

  if (String(otpRequest.payload?.userId) !== String(req.user._id)) {
    throw new ApiError(403, 'This OTP request does not belong to your account');
  }

  const emailExists = await User.findOne({
    email: newEmail,
    _id: { $ne: req.user._id },
  });

  if (emailExists) {
    throw new ApiError(409, 'Email already registered');
  }

  await checkOtp(newEmail, 'email-change', otp);

  req.user.email = newEmail;
  await req.user.save();

  res.json({
    success: true,
    message: 'Email changed and verified successfully',
    user: safe(req.user),
  });
});

// ---------- ADMIN ----------
export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const admin = await User.findOne({ email, role: 'admin' }).select('+password');
  if (!admin || !(await bcrypt.compare(password, admin.password))) {
    throw new ApiError(401, 'Invalid admin credentials');
  }
  if (admin.isBlocked) throw new ApiError(403, 'This admin account has been blocked');

  signToken(res, admin, false);
  res.json({ success: true, user: safe(admin) });
});

export const adminLogout = (req, res) => {
  res.clearCookie('adminToken', { httpOnly: true, sameSite: 'lax' });
  res.json({ success: true, message: 'Logged out' });
};
