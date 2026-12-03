import mongoose from 'mongoose';

const walletTransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['credit', 'debit'], required: true },
    source: { type: String, enum: ['admin_credit', 'refund', 'order_payment'], required: true },
    amount: { type: Number, required: true, min: 0.01, max: 99999999.99 },
    balanceAfter: { type: Number, required: true, min: 0, max: 99999999.99 },
    reason: { type: String, trim: true, maxlength: 300, default: '' },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    idempotencyKey: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

walletTransactionSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('WalletTransaction', walletTransactionSchema);
