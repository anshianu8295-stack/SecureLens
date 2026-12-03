import mongoose from 'mongoose';

const slugify = (value) =>
  String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    slug: { type: String, required: true, trim: true },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

categorySchema.pre('validate', function setSlug() {
  if (this.isModified('name') || !this.slug) this.slug = slugify(this.name);
});

categorySchema.index({ slug: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });

export default mongoose.model('Category', categorySchema);
