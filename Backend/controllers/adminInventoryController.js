import crypto from 'node:crypto';
import Product from '../models/Product.js';
import InventoryAdjustment from '../models/InventoryAdjustment.js';
import ApiError from '../utils/ApiError.js';
import adjustInventory from '../utils/adjustInventory.js';
import withTransaction from '../utils/withTransaction.js';
import asyncHandler from '../utils/asyncHandler.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listInventory = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const search = String(req.query.search || '')
    .trim()
    .slice(0, 100);
  const filter = { isDeleted: req.query.deleted === 'true' };
  if (search) {
    const expression = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: expression }, { sku: expression }];
  }
  if (req.query.category && /^[a-f\d]{24}$/i.test(String(req.query.category)))
    filter.category = req.query.category;
  const sortOptions = {
    newest: { updatedAt: -1 },
    name_asc: { name: 1 },
    name_desc: { name: -1 },
    stock_low: { stock: 1, updatedAt: -1 },
    stock_high: { stock: -1, updatedAt: -1 },
  };
  const sort = sortOptions[req.query.sort] || sortOptions.newest;
  const [products, total, summary] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
    Product.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          skus: { $sum: 1 },
          outOfStock: {
            $sum: {
              $cond: [
                { $lte: [{ $subtract: ['$stock', { $ifNull: ['$reservedStock', 0] }] }, 0] },
                1,
                0,
              ],
            },
          },
          lowStock: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gt: [{ $subtract: ['$stock', { $ifNull: ['$reservedStock', 0] }] }, 0] },
                    { $lte: [{ $subtract: ['$stock', { $ifNull: ['$reservedStock', 0] }] }, 5] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          unitsReserved: { $sum: { $ifNull: ['$reservedStock', 0] } },
        },
      },
    ]),
  ]);
  res.json({
    success: true,
    products: products.map((product) => ({
      ...product,
      id: product._id,
      onHand: Number(product.stock || 0),
      reserved: Number(product.reservedStock || 0),
      available: Math.max(0, Number(product.stock || 0) - Number(product.reservedStock || 0)),
    })),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    summary: summary[0] || { skus: 0, outOfStock: 0, lowStock: 0, unitsReserved: 0 },
  });
});

export const adjustProductStock = asyncHandler(async (req, res) => {
  const desiredStock = Number(req.body.stock);
  const reason = String(req.body.reason || '').trim();
  const idempotencyKey = String(req.body.idempotencyKey || crypto.randomUUID());
  const result = await withTransaction(async (session) => {
    const product = await Product.findOne({ _id: req.params.productId, isDeleted: false }).session(
      session,
    );
    if (!product) throw new ApiError(404, 'Active product not found');
    const delta = desiredStock - Number(product.stock || 0);
    if (!delta) return { product, duplicate: true, unchanged: true };
    const adjustment = await adjustInventory({
      productId: product._id,
      actorId: req.user._id,
      type: 'manual_adjustment',
      stockDelta: delta,
      idempotencyKey,
      reason,
      session,
    });
    const updated = await Product.findById(product._id).session(session);
    return { product: updated, duplicate: adjustment.duplicate, unchanged: false };
  });
  res.json({
    success: true,
    message: result.unchanged
      ? 'On-hand quantity is already set to this value'
      : result.duplicate
        ? 'This stock change was already applied'
        : 'Stock quantity updated',
    duplicate: result.duplicate,
    product: {
      id: result.product._id,
      name: result.product.name,
      onHand: result.product.stock,
      reserved: result.product.reservedStock || 0,
      available: Math.max(0, result.product.stock - Number(result.product.reservedStock || 0)),
    },
  });
});

export const inventoryHistory = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 15));
  const product = await Product.findById(req.params.productId).select('_id name sku').lean();
  if (!product) throw new ApiError(404, 'Product not found');
  const filter = { product: product._id };
  const [adjustments, total] = await Promise.all([
    InventoryAdjustment.find(filter)
      .populate('actor', 'name email')
      .populate('order', 'orderNumber orderStatus')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    InventoryAdjustment.countDocuments(filter),
  ]);
  res.json({
    success: true,
    product,
    adjustments,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});
