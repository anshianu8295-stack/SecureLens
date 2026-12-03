import Coupon from '../models/Coupon.js';
import ApiError from './ApiError.js';

export const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const normalizeCouponCode = (value) =>
  String(value || '')
    .trim()
    .toUpperCase();

const formatMoney = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export const priceCoupon = async (rawCode, subtotal, session = null) => {
  const code = normalizeCouponCode(rawCode);
  const query = Coupon.findOne({ code, isActive: true, isDeleted: false });
  if (session) query.session(session);
  const coupon = await query;

  if (!coupon) throw new ApiError(422, 'This coupon code is not available');

  const now = new Date();
  if (coupon.startsAt > now) throw new ApiError(422, 'This coupon is not active yet');
  if (coupon.expiresAt <= now) throw new ApiError(422, 'This coupon has expired');

  const cartSubtotal = roundMoney(subtotal);
  if (cartSubtotal < coupon.minimumOrderAmount) {
    throw new ApiError(
      422,
      `Add ${formatMoney(coupon.minimumOrderAmount - cartSubtotal)} more to use this coupon`,
    );
  }

  let discountAmount =
    coupon.discountType === 'percentage'
      ? (cartSubtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.discountType === 'percentage' && coupon.maximumDiscountAmount) {
    discountAmount = Math.min(discountAmount, coupon.maximumDiscountAmount);
  }

  discountAmount = roundMoney(Math.min(discountAmount, cartSubtotal));
  if (discountAmount <= 0)
    throw new ApiError(422, 'This coupon does not apply to the current order');

  return {
    coupon,
    discountAmount,
    totalAmount: roundMoney(cartSubtotal - discountAmount),
  };
};
