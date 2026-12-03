import Category from '../models/Category.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listPublicCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isDeleted: false })
    .select('name slug description')
    .sort({ name: 1 });
  res.json({ success: true, categories });
});

export const listAdminCategories = asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 50);
  const search = String(req.query.search || '').trim();
  const status = ['active', 'deleted'].includes(req.query.status) ? req.query.status : 'all';
  const filter = {};

  if (search)
    filter.$or = [
      { name: new RegExp(escapeRegex(search), 'i') },
      { description: new RegExp(escapeRegex(search), 'i') },
    ];
  if (status === 'active') filter.isDeleted = false;
  if (status === 'deleted') filter.isDeleted = true;

  const [categories, total] = await Promise.all([
    Category.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Category.countDocuments(filter),
  ]);
  const ids = categories.map((category) => category._id);
  const productCounts = ids.length
    ? await Product.aggregate([
        { $match: { category: { $in: ids }, isDeleted: false } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ])
    : [];
  const countByCategory = new Map(productCounts.map((item) => [String(item._id), item.count]));

  res.json({
    success: true,
    categories: categories.map((category) => ({
      ...category,
      productCount: countByCategory.get(String(category._id)) || 0,
    })),
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create({
    name: req.body.name,
    description: req.body.description || '',
  });
  res.status(201).json({ success: true, message: 'Category created', category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, isDeleted: false });
  if (!category) throw new ApiError(404, 'Category not found');
  category.name = req.body.name;
  category.description = req.body.description || '';
  await category.save();
  res.json({ success: true, message: 'Category updated', category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, isDeleted: false });
  if (!category) throw new ApiError(404, 'Category not found');
  category.isDeleted = true;
  await category.save();
  res.json({ success: true, message: 'Category moved to deleted items' });
});

export const restoreCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, isDeleted: true });
  if (!category) throw new ApiError(404, 'Deleted category not found');
  category.isDeleted = false;
  await category.save();
  res.json({ success: true, message: 'Category restored', category });
});
