import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema({
  email: { type: String, required: true },
  purpose: { type: String, enum: ['register', 'reset', 'email-change'], required: true },
  otpHash: String,
  payload: { type: Object, default: {} },
  attempts: { type: Number, default: 0 },
  lastSentAt: Date,
  expiresAt: { type: Date, index: { expires: 600 } }, // 10 minute kazhinjaal automatic delete
});

otpSchema.index({ email: 1, purpose: 1 }, { unique: true });

export default mongoose.model('Otp', otpSchema);
