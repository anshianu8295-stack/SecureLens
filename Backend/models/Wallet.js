import mongoose from 'mongoose';

const walletSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    balance: { type: Number, min: 0, max: 99999999.99, default: 0 },
  },
  { timestamps: true },
);

export default mongoose.model('Wallet', walletSchema);
