import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import adjustInventory from '../utils/adjustInventory.js';
import withTransaction from '../utils/withTransaction.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const serverDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const uploadDirectory = path.resolve(serverDirectory, 'uploads', 'products');
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const asPublicProduct = (product) => ({
  id: product._id,
  name: product.name,
  slug: product.slug,
  sku: product.sku,
  description: product.description,
  price: product.price,
  compareAtPrice: product.compareAtPrice,
  discountPercent:
    product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : 0,
  category:
    product.category && typeof product.category === 'object'
      ? { id: product.category._id, name: product.category.name, slug: product.category.slug }
      : product.category,
  stock: Math.max(0, Number(product.stock || 0) - Number(product.reservedStock || 0)),
  available: Number(product.stock || 0) - Number(product.reservedStock || 0) > 0,
  status: product.status,
  images: product.images || [],
  highlights: product.highlights || [],
  createdAt: product.createdAt,
});

const withRatingSummaries = async (products) => {
  if (!products.length) return [];

  const summaries = await Review.aggregate([
    { $match: { product: { $in: products.map((product) => product._id) } } },
    {
      $group: {
        _id: '$product',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);
  const summaryByProduct = new Map(
    summaries.map((summary) => [
      String(summary._id),
      { averageRating: Number(summary.averageRating.toFixed(1)), reviewCount: summary.reviewCount },
    ]),
  );

  return products.map((product) => ({
    ...asPublicProduct(product),
    ...(summaryByProduct.get(String(product._id)) || { averageRating: 0, reviewCount: 0 }),
  }));
};

const parsePriceFilter = (value, label) => {
  if (value === undefined || value === '') return undefined;
  const price = Number(value);
  if (!Number.isFinite(price) || price < 0 || price > 99999999.99) {
    throw new ApiError(400, `${label} must be a valid non-negative price`);
  }
  return price;
};

export const listProducts = asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 12, 1), 48);
  const search = String(req.query.search || '')
    .trim()
    .slice(0, 100);
  const minPrice = parsePriceFilter(req.query.minPrice, 'Minimum price');
  const maxPrice = parsePriceFilter(req.query.maxPrice, 'Maximum price');
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new ApiError(400, 'Minimum price must be less than or equal to maximum price');
  }

  const allowedSorts = {
    newest: { createdAt: -1 },
    'price-asc': { price: 1, name: 1 },
    'price-desc': { price: -1, name: 1 },
    'name-asc': { name: 1 },
    'name-desc': { name: -1 },
  };
  const sort = allowedSorts[req.query.sort] || allowedSorts.newest;
  const activeCategories = await Category.find({ isDeleted: false }).select('_id').lean();
  const filter = {
    status: 'published',
    isDeleted: false,
    $expr: { $gt: [{ $subtract: ['$stock', { $ifNull: ['$reservedStock', 0] }] }, 0] },
    category: { $in: activeCategories.map((category) => category._id) },
  };
  if (req.query.category) {
    if (!/^[a-f\d]{24}$/i.test(String(req.query.category)))
      throw new ApiError(400, 'Invalid category ID');
    const category = await Category.findOne({ _id: req.query.category, isDeleted: false }).select(
      '_id',
    );
    if (!category) throw new ApiError(404, 'Category not found');
    filter.category = category._id;
  }
  if (search)
    filter.$or = [
      { name: new RegExp(escapeRegex(search), 'i') },
      { description: new RegExp(escapeRegex(search), 'i') },
      { sku: new RegExp(escapeRegex(search), 'i') },
    ];
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);
  const publicProducts = await withRatingSummaries(products);
  res.json({
    success: true,
    products: publicProducts,
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
    sort: req.query.sort in allowedSorts ? req.query.sort : 'newest',
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    status: 'published',
    isDeleted: false,
  }).populate('category', 'name slug isDeleted');
  if (!product || !product.category || product.category.isDeleted) {
    throw new ApiError(404, 'This product is no longer available');
  }
  let related = await Product.find({
    _id: { $ne: product._id },
    category: product.category._id,
    status: 'published',
    isDeleted: false,
    $expr: { $gt: [{ $subtract: ['$stock', { $ifNull: ['$reservedStock', 0] }] }, 0] },
  })
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .limit(4)
    .lean();

  if (related.length < 4) {
    const activeCategories = await Category.find({ isDeleted: false }).select('_id').lean();
    const excludedIds = [product._id, ...related.map((item) => item._id)];
    const additional = await Product.find({
      _id: { $nin: excludedIds },
      category: { $in: activeCategories.map((category) => category._id) },
      status: 'published',
      isDeleted: false,
      $expr: { $gt: [{ $subtract: ['$stock', { $ifNull: ['$reservedStock', 0] }] }, 0] },
    })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(4 - related.length)
      .lean();
    related = [...related, ...additional];
  }

  const [publicProduct, publicRelated] = await Promise.all([
    withRatingSummaries([product]),
    withRatingSummaries(related),
  ]);

  res.json({ success: true, product: publicProduct[0], related: publicRelated });
});

export const listAdminProducts = asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 50);
  const search = String(req.query.search || '')
    .trim()
    .slice(0, 100);
  const status = ['draft', 'published', 'deleted'].includes(req.query.status)
    ? req.query.status
    : 'all';
  const filter = {};
  if (status === 'deleted') filter.isDeleted = true;
  else {
    filter.isDeleted = false;
    if (status !== 'all') filter.status = status;
  }
  if (search)
    filter.$or = [
      { name: new RegExp(escapeRegex(search), 'i') },
      { sku: new RegExp(escapeRegex(search), 'i') },
      { description: new RegExp(escapeRegex(search), 'i') },
    ];
  if (req.query.category && /^[a-f\d]{24}$/i.test(String(req.query.category)))
    filter.category = req.query.category;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name isDeleted')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);
  res.json({
    success: true,
    products: products.map((product) => ({ ...product, id: product._id })),
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  });
});

export const uploadProductImages = asyncHandler(async (req, res) => {
  if (!req.files?.length) throw new ApiError(400, 'Choose at least one product image');
  await fs.mkdir(uploadDirectory, { recursive: true });
  const writtenFiles = [];
  const images = [];

  try {
    for (const file of req.files) {
      const metadata = await sharp(file.buffer, { failOn: 'error' }).metadata();
      if (!['jpeg', 'png', 'webp'].includes(metadata.format)) {
        throw new ApiError(400, 'Each file must be a valid JPG, PNG, or WEBP image');
      }
      const fileName = `${crypto.randomUUID()}.webp`;
      const outputPath = path.join(uploadDirectory, fileName);
      await sharp(file.buffer)
        .rotate()
        .resize(1600, 1200, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 84 })
        .toFile(outputPath);
      writtenFiles.push(outputPath);
      images.push(`/uploads/products/${fileName}`);
    }
  } catch (error) {
    await Promise.all(writtenFiles.map((filePath) => fs.rm(filePath, { force: true })));
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, 'One of the selected files is not a readable image');
  }

  res.status(201).json({ success: true, images });
});

const requireActiveCategory = async (categoryId, session) => {
  const query = Category.findOne({ _id: categoryId, isDeleted: false });
  if (session) query.session(session);
  const category = await query;
  if (!category) throw new ApiError(400, 'Choose an active category');
  return category;
};

const productInput = (body) => ({
  name: body.name,
  sku: body.sku || '',
  description: body.description,
  price: body.price,
  compareAtPrice: body.compareAtPrice ? Number(body.compareAtPrice) : null,
  category: body.category,
  status: body.status,
  images: body.images,
  highlights: body.highlights || [],
});

export const createProduct = asyncHandler(async (req, res) => {
  const created = await withTransaction(async (session) => {
    await requireActiveCategory(req.body.category, session);
    const [created] = await Product.create(
      [{ ...productInput(req.body), stock: 0, reservedStock: 0 }],
      { session },
    );
    const openingStock = Number(req.body.stock || 0);
    if (openingStock > 0) {
      await adjustInventory({
        productId: created._id,
        actorId: req.user._id,
        type: 'opening',
        stockDelta: openingStock,
        idempotencyKey: `product-opening:${created._id}`,
        reason: 'Initial stock when product was created',
        session,
      });
    }
    return created._id;
  });
  const product = await Product.findById(created).populate('category', 'name slug');
  res
    .status(201)
    .json({ success: true, message: 'Product created', product: asPublicProduct(product) });
});

export const updateProduct = asyncHandler(async (req, res) => {
  await withTransaction(async (session) => {
    const existing = await Product.findOne({ _id: req.params.id, isDeleted: false }).session(
      session,
    );
    if (!existing) throw new ApiError(404, 'Product not found');
    await requireActiveCategory(req.body.category, session);
    const desiredStock = Number(req.body.stock);
    const stockDelta = desiredStock - Number(existing.stock || 0);
    Object.assign(existing, productInput(req.body));
    await existing.save({ session });
    if (stockDelta !== 0) {
      await adjustInventory({
        productId: existing._id,
        actorId: req.user._id,
        type: 'manual_adjustment',
        stockDelta,
        idempotencyKey: `product-edit:${existing._id}:${req.body.idempotencyKey || crypto.randomUUID()}`,
        reason: String(req.body.stockReason || 'Stock changed while editing product').slice(0, 300),
        session,
      });
    }
  });
  const product = await Product.findById(req.params.id).populate('category', 'name slug');
  res.json({ success: true, message: 'Product updated', product: asPublicProduct(product) });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isDeleted: false });
  if (!product) throw new ApiError(404, 'Product not found');
  product.isDeleted = true;
  await product.save();
  res.json({ success: true, message: 'Product moved to deleted items' });
});

export const restoreProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isDeleted: true });
  if (!product) throw new ApiError(404, 'Deleted product not found');
  await requireActiveCategory(product.category);
  product.isDeleted = false;
  await product.save();
  res.json({ success: true, message: 'Product restored' });
});
