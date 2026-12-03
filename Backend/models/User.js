import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: {
      type: String,
      trim: true,
      unique: true,
      sparse: true, // admin-nu phone venda
      required: function () {
        return this.isNew && this.role === 'user' && !this.googleId;
      },
    },
    company: { type: String, trim: true, default: '' },
    password: {
      type: String,
      required: function () {
        return this.isNew && (this.role === 'admin' || !this.googleId);
      },
      select: false,
    },
    googleId: { type: String, unique: true, sparse: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    isBlocked: { type: Boolean, default: false },
    profileImage: { type: String, default: '' },
  },
  { timestamps: true },
);

export default mongoose.model('User', userSchema);
