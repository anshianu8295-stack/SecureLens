import Product from '../models/Product.js';
import Review from '../models/Review.js';
import Order from '../models/Order.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toPublicReview = (review) => ({
  id: review._id,
  productId: review.product?._id,
  productName: review.product?.name || 'SecureLens product',
  productImage: review.product?.images?.[0] || '',
  reviewerName: String(review.user?.name || 'Customer')
    .trim()
    .split(/\s+/)[0],
  rating: review.rating,
  title: review.title,
  comment: review.comment,
  verifiedPurchase: true,
  createdAt: review.createdAt,
});

export const listReviews = asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 9, 1), 24);
  const search = String(req.query.search || '')
    .trim()
    .slice(0, 100);
  const filter = {};

  if (req.query.productId) {
    const product = await Product.findOne({
      _id: req.query.productId,
      status: 'published',
      isDeleted: false,
    }).select('_id');
    if (!product) throw new ApiError(404, 'Product not found');
    filter.product = product._id;
  } else {
    const activeProductIds = await Product.find({ status: 'published', isDeleted: false }).distinct(
      '_id',
    );
    filter.product = { $in: activeProductIds };
  }

  if (req.query.rating) filter.rating = Number(req.query.rating);

  if (search) {
    const matcher = new RegExp(escapeRegex(search), 'i');
    const matchingProducts = await Product.find({
      status: 'published',
      isDeleted: false,
      $or: [{ name: matcher }, { sku: matcher }],
    }).distinct('_id');

    filter.$or = [{ title: matcher }, { comment: matcher }, { product: { $in: matchingProducts } }];
  }

  const summaryFilter = { product: filter.product };
  const sortOptions = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    highest: { rating: -1, createdAt: -1 },
    lowest: { rating: 1, createdAt: -1 },
  };
  const sort = sortOptions[req.query.sort] || sortOptions.newest;

  const [reviews, total, summaryRows] = await Promise.all([
    Review.find(filter)
      .populate('product', 'name images')
      .populate('user', 'name')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter),
    Review.aggregate([
      { $match: summaryFilter },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
          fiveStars: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
          fourStars: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
          threeStars: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
          twoStars: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
          oneStar: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const summary = summaryRows[0] || {
    averageRating: 0,
    totalReviews: 0,
    fiveStars: 0,
    fourStars: 0,
    threeStars: 0,
    twoStars: 0,
    oneStar: 0,
  };

  res.json({
    success: true,
    reviews: reviews.map(toPublicReview),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    summary: {
      averageRating: Number(summary.averageRating.toFixed(1)),
      totalReviews: summary.totalReviews,
      ratings: {
        5: summary.fiveStars,
        4: summary.fourStars,
        3: summary.threeStars,
        2: summary.twoStars,
        1: summary.oneStar,
      },
    },
  });
});

export const createReview = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    status: 'published',
    isDeleted: false,
  }).select('_id');

  if (!product) throw new ApiError(404, 'Product not found');

  const deliveredOrder = await Order.findOne({
    user: req.user._id,
    orderStatus: 'delivered',
    'items.product': product._id,
  }).select('_id');

  if (!deliveredOrder) {
    throw new ApiError(403, 'You can review this product after its order is delivered');
  }

  try {
    const [review] = await Review.create([
      {
        product: product._id,
        user: req.user._id,
        order: deliveredOrder._id,
        rating: Number(req.body.rating),
        title: String(req.body.title || '').trim(),
        comment: String(req.body.comment).trim(),
      },
    ]);

    const savedReview = await Review.findById(review._id)
      .populate('product', 'name images')
      .populate('user', 'name')
      .lean();

    res.status(201).json({ success: true, review: toPublicReview(savedReview) });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'You have already reviewed this product');
    }
    throw error;
  }
});
