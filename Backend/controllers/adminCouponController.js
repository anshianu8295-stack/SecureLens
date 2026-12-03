import Coupon from '../models/Coupon.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { normalizeCouponCode } from '../utils/couponPricing.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const couponPayload = (body) => {
  const discountType = body.discountType;
  const discountValue = Number(body.discountValue);
  const minimumOrderAmount = Number(body.minimumOrderAmount || 0);
  const maximumDiscountAmount = body.maximumDiscountAmount
    ? Number(body.maximumDiscountAmount)
    : null;
  const startsAt = body.startsAt ? new Date(body.startsAt) : new Date();
  const expiresAt = new Date(body.expiresAt);

  if (discountType === 'percentage' && discountValue > 100) {
    throw new ApiError(422, 'Percentage discount cannot exceed 100%');
  }
  if (discountType === 'fixed' && maximumDiscountAmount !== null) {
    throw new ApiError(422, 'Maximum discount is only used for percentage coupons');
  }
  if (
    Number.isNaN(startsAt.getTime()) ||
    Number.isNaN(expiresAt.getTime()) ||
    expiresAt <= startsAt
  ) {
    throw new ApiError(422, 'Expiry date must be after the start date');
  }

  return {
    code: normalizeCouponCode(body.code),
    discountType,
    discountValue,
    minimumOrderAmount,
    maximumDiscountAmount,
    startsAt,
    expiresAt,
    isActive: body.isActive !== false,
  };
};

const statusFilter = (status, now) => {
  if (status === 'deleted') return { isDeleted: true };
  if (status === 'active')
    return { isDeleted: false, isActive: true, startsAt: { $lte: now }, expiresAt: { $gt: now } };
  if (status === 'scheduled') return { isDeleted: false, isActive: true, startsAt: { $gt: now } };
  if (status === 'expired') return { isDeleted: false, expiresAt: { $lte: now } };
  if (status === 'inactive') return { isDeleted: false, isActive: false };
  return {};
};

export const listCoupons = asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 50);
  const search = String(req.query.search || '')
    .trim()
    .slice(0, 100);
  const status = ['all', 'active', 'inactive', 'scheduled', 'expired', 'deleted'].includes(
    req.query.status,
  )
    ? req.query.status
    : 'all';
  const filter = statusFilter(status, new Date());

  if (search) filter.code = new RegExp(escapeRegex(search), 'i');

  const [coupons, total, active, scheduled, expired] = await Promise.all([
    Coupon.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Coupon.countDocuments(filter),
    Coupon.countDocuments(statusFilter('active', new Date())),
    Coupon.countDocuments(statusFilter('scheduled', new Date())),
    Coupon.countDocuments(statusFilter('expired', new Date())),
  ]);

  res.json({
    success: true,
    coupons,
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
    stats: { active, scheduled, expired },
  });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const payload = couponPayload(req.body);
  const coupon = await Coupon.create({ ...payload, createdBy: req.user._id });
  res.status(201).json({ success: true, message: 'Coupon created', coupon });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findOne({ _id: req.params.id, isDeleted: false });
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  Object.assign(coupon, couponPayload(req.body));
  await coupon.save();
  res.json({ success: true, message: 'Coupon updated', coupon });
});

export const setCouponStatus = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findOne({ _id: req.params.id, isDeleted: false });
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  coupon.isActive = req.body.isActive;
  await coupon.save();
  res.json({
    success: true,
    message: coupon.isActive ? 'Coupon activated' : 'Coupon deactivated',
    coupon,
  });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findOne({ _id: req.params.id, isDeleted: false });
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  coupon.isDeleted = true;
  coupon.isActive = false;
  await coupon.save();
  res.json({ success: true, message: 'Coupon moved to deleted items' });
});

export const restoreCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findOne({ _id: req.params.id, isDeleted: true });
  if (!coupon) throw new ApiError(404, 'Deleted coupon not found');
  coupon.isDeleted = false;
  coupon.isActive = true;
  await coupon.save();
  res.json({ success: true, message: 'Coupon restored', coupon });
});
