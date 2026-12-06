import Order from '../models/Order.js';
import User from '../models/User.js';
import Wallet from '../models/Wallet.js';
import WalletTransaction from '../models/WalletTransaction.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import applyWalletTransaction from '../utils/walletLedger.js';
import adjustInventory from '../utils/adjustInventory.js';
import withTransaction from '../utils/withTransaction.js';

export const getMyWallet = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const [wallet, transactions, total] = await Promise.all([
    Wallet.findOne({ user: req.user._id }).lean(),
    WalletTransaction.find({ user: req.user._id })
      .populate('order', 'orderNumber')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    WalletTransaction.countDocuments({ user: req.user._id }),
  ]);
  res.json({
    success: true,
    wallet: { balance: wallet?.balance || 0, currency: 'INR' },
    transactions,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});

export const findCustomerWallet = asyncHandler(async (req, res) => {
  const email = String(req.query.email || '')
    .trim()
    .toLowerCase();
  if (!email) throw new ApiError(422, 'Enter a customer email address');
  const user = await User.findOne({ email, role: 'user' })
    .select('_id name email phone isBlocked')
    .lean();
  if (!user) throw new ApiError(404, 'Customer not found');
  const [wallet, transactions] = await Promise.all([
    Wallet.findOne({ user: user._id }).lean(),
    WalletTransaction.find({ user: user._id })
      .populate('order', 'orderNumber')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);
  res.json({
    success: true,
    customer: user,
    wallet: { balance: wallet?.balance || 0 },
    transactions,
  });
});

export const creditCustomerWallet = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '')
    .trim()
    .toLowerCase();
  const user = await User.findOne({ email, role: 'user' }).select('_id name email').lean();
  if (!user) throw new ApiError(404, 'Customer not found');
  const result = await withTransaction((session) =>
    applyWalletTransaction({
      userId: user._id,
      type: 'credit',
      source: 'admin_credit',
      amount: Number(req.body.amount),
      reason: req.body.reason,
      actorId: req.user._id,
      idempotencyKey: req.body.idempotencyKey,
      session,
    }),
  );
  res.status(201).json({
    success: true,
    message: 'Wallet credit added',
    customer: user,
    wallet: { balance: result.wallet.balance },
    transaction: result.transaction,
  });
});

export const creditOrderRefundToWallet = asyncHandler(async (req, res) => {
  const order = await withTransaction(async (session) => {
    const current = await Order.findById(req.params.id).session(session);
    if (!current) throw new ApiError(404, 'Order not found');
    if (current.returnRequest?.status === 'completed' && current.refundMethod === 'wallet')
      return current;
    if (!['accepted', 'processing'].includes(current.returnRequest?.status))
      throw new ApiError(409, 'Accept the return request before crediting its refund');
    if (current.inventoryState !== 'committed')
      throw new ApiError(409, 'This order inventory is not eligible for return restocking');
    if (current.paymentStatus !== 'paid')
      throw new ApiError(409, 'This order is not eligible for a wallet refund');
    const { transaction } = await applyWalletTransaction({
      userId: current.user,
      type: 'credit',
      source: 'refund',
      amount: current.totalAmount,
      reason: String(req.body.reason || 'Approved order return')
        .trim()
        .slice(0, 300),
      orderId: current._id,
      actorId: req.user._id,
      idempotencyKey: `order:${current._id}:wallet-refund:return`,
      session,
    });
    for (const item of current.items) {
      await adjustInventory({
        productId: item.product,
        orderId: current._id,
        actorId: req.user._id,
        type: 'return_restock',
        stockDelta: item.quantity,
        idempotencyKey: `order:${current._id}:wallet-return-restock:${item.product}`,
        reason: 'Returned order refunded to customer wallet',
        session,
      });
    }
    const previousReturnStatus = current.returnRequest.status;
    current.returnRequest.status = 'completed';
    current.returnRequest.completedAt = new Date();
    current.inventoryState = 'returned';
    current.refundMethod = 'wallet';
    current.refundStatus = 'processed';
    current.paymentStatus = 'refunded';
    current.orderHistory.push({
      event: 'return_completed_wallet_refund',
      from: previousReturnStatus,
      to: 'completed',
      actor: req.user._id,
      note: String(req.body.reason || 'Refund credited to customer wallet').slice(0, 300),
      idempotencyKey: transaction.idempotencyKey,
    });
    current.paymentHistory.push({
      event: 'wallet_refund_credited',
      status: 'refunded',
      amount: current.totalAmount,
      reason: String(req.body.reason || 'Approved order return').slice(0, 300),
      actor: req.user._id,
      idempotencyKey: transaction.idempotencyKey,
    });
    await current.save({ session });
    return current;
  });
  res.json({ success: true, message: 'Return completed and refund credited to wallet', order });
});
