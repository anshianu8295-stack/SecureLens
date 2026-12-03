import mongoose from 'mongoose';

const addressSnapshotSchema = new mongoose.Schema(
  {
    label: { type: String, default: 'Home' },
    fullName: { type: String, required: true },
    company: { type: String, default: '' },
    phone: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String, default: '' },
    landmark: { type: String, default: '' },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
  },
  { _id: false },
);

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    sku: { type: String, default: '' },
    image: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const paymentAttemptSchema = new mongoose.Schema(
  {
    razorpayOrderId: { type: String, required: true },
    status: { type: String, enum: ['created', 'failed', 'paid', 'expired'], default: 'created' },
    paymentId: { type: String, default: '' },
    failureReason: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const orderHistorySchema = new mongoose.Schema(
  {
    event: { type: String, required: true },
    from: { type: String, default: '' },
    to: { type: String, default: '' },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    note: { type: String, maxlength: 500, default: '' },
    idempotencyKey: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const paymentHistorySchema = new mongoose.Schema(
  {
    event: { type: String, required: true },
    status: { type: String, default: '' },
    providerOrderId: { type: String, default: '' },
    paymentId: { type: String, default: '' },
    refundId: { type: String, default: '' },
    amount: { type: Number, default: 0 },
    reason: { type: String, maxlength: 300, default: '' },
    idempotencyKey: { type: String, default: '' },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    idempotencyKey: { type: String, default: '', index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], required: true, validate: (items) => items.length > 0 },
    address: { type: addressSnapshotSchema, required: true },
    currency: { type: String, enum: ['INR'], default: 'INR' },
    subtotal: { type: Number, required: true, min: 0 },
    shippingAmount: { type: Number, required: true, min: 0, default: 0 },
    taxAmount: { type: Number, required: true, min: 0, default: 0 },
    coupon: {
      code: { type: String, default: '' },
      discountType: { type: String, enum: ['', 'percentage', 'fixed'], default: '' },
      discountValue: { type: Number, min: 0, default: 0 },
      discountAmount: { type: Number, min: 0, default: 0 },
    },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ['cod', 'razorpay', 'wallet'], required: true },
    paymentStatus: {
      type: String,
      enum: [
        'cod_due',
        'pending',
        'failed',
        'paid',
        'refund_pending',
        'refund_failed',
        'refunded',
      ],
      required: true,
    },
    refundStatus: {
      type: String,
      enum: ['not_required', 'pending', 'failed', 'processed'],
      default: 'not_required',
    },
    refundId: { type: String, default: '' },
    refundIdempotencyKey: { type: String, default: '' },
    refundMethod: { type: String, enum: ['', 'razorpay', 'cash', 'wallet'], default: '' },
    inventoryState: {
      type: String,
      enum: ['reserved', 'committed', 'released', 'returned'],
      default: 'reserved',
    },
    orderStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'],
      default: 'pending',
      index: true,
    },
    razorpayOrderId: { type: String, default: '' },
    razorpayPaymentId: { type: String, default: '' },
    paymentAttempts: { type: [paymentAttemptSchema], default: [] },
    orderHistory: { type: [orderHistorySchema], default: [] },
    paymentHistory: { type: [paymentHistorySchema], default: [] },
    cancelReason: { type: String, default: '' },
    returnRequest: {
      reason: { type: String, default: '' },
      status: {
        type: String,
        enum: ['', 'requested', 'accepted', 'rejected', 'processing', 'completed'],
        default: '',
      },
      requestedAt: { type: Date, default: null },
      reviewedAt: { type: Date, default: null },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      adminNote: { type: String, maxlength: 500, default: '' },
      completedAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index(
  { user: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string', $gt: '' } } },
);

export default mongoose.model('Order', orderSchema);
