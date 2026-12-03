import mongoose from 'mongoose';

const inventoryAdjustmentSchema = new mongoose.Schema(
  {
    idempotencyKey: { type: String, required: true, unique: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    type: {
      type: String,
      enum: [
        'opening',
        'manual_adjustment',
        'reservation_created',
        'reservation_released',
        'sale_committed',
        'cancellation_restock',
        'return_restock',
        'legacy_migration',
      ],
      required: true,
    },
    quantityDelta: { type: Number, required: true },
    reservedDelta: { type: Number, required: true, default: 0 },
    stockBefore: { type: Number, required: true, min: 0 },
    stockAfter: { type: Number, required: true, min: 0 },
    reservedBefore: { type: Number, required: true, min: 0 },
    reservedAfter: { type: Number, required: true, min: 0 },
    reason: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true },
);

inventoryAdjustmentSchema.index({ product: 1, createdAt: -1 });
inventoryAdjustmentSchema.index({ order: 1, createdAt: 1 });

export default mongoose.model('InventoryAdjustment', inventoryAdjustmentSchema);
