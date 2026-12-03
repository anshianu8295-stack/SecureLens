import crypto from 'crypto';
import Otp from '../models/Otp.js';
import ApiError from './ApiError.js';
import sendEmail from './sendEmail.js';

const OTP_TTL_MS = 60 * 1000; // OTP 60 second-il expire
const RESEND_GAP_MS = 30 * 1000; // 30 second kazhinjaal mathram resend
const hash = (o) => crypto.createHash('sha256').update(o).digest('hex');

export const issueOtp = async (email, purpose, payload = {}) => {
  const existing = await Otp.findOne({ email, purpose });
  if (existing && Date.now() - existing.lastSentAt.getTime() < RESEND_GAP_MS) {
    throw new ApiError(429, 'Please wait before requesting another OTP');
  }
  const otp = String(crypto.randomInt(100000, 1000000));
  // Deliver first so an email outage does not save a code the user never received.
  await sendEmail(
    email,
    'Your SecureLens OTP',
    `Your SecureLens verification code is ${otp}. It expires in 1 minute. If you did not request this code, you can ignore this email.`,
  );
  await Otp.findOneAndUpdate(
    { email, purpose },
    {
      otpHash: hash(otp),
      payload,
      attempts: 0,
      lastSentAt: new Date(),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    },
    { upsert: true, new: true },
  );
  return { expiresIn: OTP_TTL_MS / 1000, resendIn: RESEND_GAP_MS / 1000 };
};

export const checkOtp = async (email, purpose, otp) => {
  const rec = await Otp.findOne({ email, purpose });
  if (!rec) throw new ApiError(400, 'OTP not found or expired');
  if (rec.expiresAt < new Date()) throw new ApiError(400, 'OTP expired. Please resend');
  if (rec.attempts >= 5) throw new ApiError(429, 'Too many wrong attempts. Request a new OTP');
  if (rec.otpHash !== hash(String(otp))) {
    rec.attempts += 1;
    await rec.save();
    throw new ApiError(400, 'Invalid OTP');
  }
  await rec.deleteOne();
  return rec.payload;
};
