import Cart from '../models/Cart.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { priceCoupon, roundMoney } from '../utils/couponPricing.js';

export const validateCoupon = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id })
    .populate('items.product', 'price stock reservedStock status isDeleted')
    .lean();

  if (!cart?.items?.length) throw new ApiError(400, 'Your cart is empty');

  let subtotal = 0;
  for (const item of cart.items) {
    const product = item.product;
    if (!product || product.isDeleted || product.status !== 'published') {
      throw new ApiError(409, 'A product in your cart is no longer available');
    }
    const availableStock = Number(product.stock || 0) - Number(product.reservedStock || 0);
    if (availableStock < item.quantity) {
      throw new ApiError(
        409,
        `Only ${Math.max(availableStock, 0)} of this product remain in stock`,
      );
    }
    subtotal += Number(product.price) * item.quantity;
  }
  subtotal = roundMoney(subtotal);

  const { coupon, discountAmount, totalAmount } = await priceCoupon(req.body.code, subtotal);
  res.json({
    success: true,
    message: 'Coupon applied',
    coupon: {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount,
    },
    subtotal,
    totalAmount,
  });
});
