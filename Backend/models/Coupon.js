import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 3,
      maxlength: 24,
      unique: true,
    },
    discountType: { type: String, enum: ['percentage', 'fixed'], required: true },
    discountValue: { type: Number, required: true, min: 0.01, max: 99999999.99 },
    minimumOrderAmount: { type: Number, min: 0, max: 99999999.99, default: 0 },
    maximumDiscountAmount: { type: Number, min: 0.01, max: 99999999.99, default: null },
    startsAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true },
    isActive: { type: Boolean, default: true, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

couponSchema.index({ isDeleted: 1, isActive: 1, createdAt: -1 });
couponSchema.index({ expiresAt: 1 });

export default mongoose.model('Coupon', couponSchema);
