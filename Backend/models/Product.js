import mongoose from 'mongoose';

const slugify = (value) =>
  String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    slug: { type: String, required: true, trim: true },
    sku: { type: String, trim: true, uppercase: true, maxlength: 40, default: '' },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    price: { type: Number, required: true, min: 0.01, max: 99999999.99 },
    compareAtPrice: { type: Number, min: 0.01, max: 99999999.99, default: null },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    stock: { type: Number, required: true, min: 0, max: 999999, default: 0 },
    reservedStock: { type: Number, min: 0, max: 999999, default: 0 },
    stockVersion: { type: Number, min: 0, default: 0 },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    images: {
      type: [String],
      validate: [(items) => items.length <= 8, 'A product can have up to 8 images'],
    },
    highlights: {
      type: [String],
      default: [],
      validate: [(items) => items.length <= 8, 'A product can have up to 8 highlights'],
    },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

productSchema.virtual('availableStock').get(function availableStock() {
  return Math.max(0, this.stock - (this.reservedStock || 0));
});

productSchema.pre('validate', function setSlug() {
  if (this.isModified('name') || !this.slug) this.slug = slugify(this.name);
});

productSchema.index({ slug: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
productSchema.index({ status: 1, isDeleted: 1, createdAt: -1 });
productSchema.index({ category: 1, status: 1, isDeleted: 1, stock: 1 });

export default mongoose.model('Product', productSchema);
