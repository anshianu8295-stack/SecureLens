import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import Order from '../models/Order.js';
import User from '../models/User.js';
import InventoryAdjustment from '../models/InventoryAdjustment.js';
import ApiError from '../utils/ApiError.js';
import adjustInventory from '../utils/adjustInventory.js';
import withTransaction from '../utils/withTransaction.js';
import applyWalletTransaction from '../utils/walletLedger.js';
import asyncHandler from '../utils/asyncHandler.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const transitions = {
  confirmed: 'shipped',
  shipped: 'out_for_delivery',
  out_for_delivery: 'delivered',
};

const reconcileCapturedPayment = async (orderId, actorId) => {
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.paymentMethod !== 'razorpay')
    throw new ApiError(400, 'This order does not use Razorpay');
  if (order.paymentStatus === 'paid') return { order, paid: true };
  if (!['pending', 'failed'].includes(order.paymentStatus))
    throw new ApiError(409, 'This order is not waiting for a payment reconciliation');
  if (!order.razorpayOrderId) throw new ApiError(409, 'This order has no Razorpay payment session');
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)
    throw new ApiError(503, 'Razorpay verification is not configured on the server');

  const gateway = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
  const result = await gateway.orders.fetchPayments(order.razorpayOrderId);
  const payments = (result.items || []).filter(
    (payment) => payment.order_id === order.razorpayOrderId,
  );
  let payment = payments.find((entry) => ['captured', 'authorized'].includes(entry.status));
  if (!payment) {
    const checked = await withTransaction(async (session) => {
      const current = await Order.findById(order._id).session(session);
      if (!current) throw new ApiError(404, 'Order not found');
      current.paymentHistory.push({
        event: 'provider_payment_reconciliation_checked',
        status: current.paymentStatus,
        providerOrderId: current.razorpayOrderId,
        amount: current.totalAmount,
        reason: `Provider reports ${payments.length} payment attempt(s), none captured or authorized`,
        actor: actorId,
      });
      await current.save({ session });
      return current;
    });
    return { order: checked, paid: false };
  }
  if (
    Number(payment.amount) !== Math.round(order.totalAmount * 100) ||
    payment.currency !== order.currency
  ) {
    throw new ApiError(409, 'Razorpay payment amount or currency does not match this order');
  }
  if (payment.status === 'authorized')
    payment = await gateway.payments.capture(
      payment.id,
      Math.round(order.totalAmount * 100),
      order.currency,
    );
  if (payment.status !== 'captured')
    throw new ApiError(409, 'Razorpay has not confirmed a captured payment');

  const confirmed = await withTransaction(async (session) => {
    const current = await Order.findById(order._id).session(session);
    if (!current) throw new ApiError(404, 'Order not found');
    if (current.paymentStatus === 'paid' && current.razorpayPaymentId === payment.id)
      return current;
    if (current.orderStatus === 'cancelled' || current.paymentStatus === 'paid')
      throw new ApiError(
        409,
        'Order changed while payment was being reconciled; review its payment history',
      );
    for (const item of current.items)
      await adjustInventory({
        productId: item.product,
        orderId: current._id,
        actorId,
        type: 'sale_committed',
        stockDelta: -item.quantity,
        reservedDelta: -item.quantity,
        idempotencyKey: `order:${current._id}:payment:${payment.id}:${item.product}`,
        reason: 'Razorpay payment reconciled from provider status',
        session,
      });
    current.paymentStatus = 'paid';
    current.razorpayPaymentId = payment.id;
    current.orderStatus = 'confirmed';
    current.inventoryState = 'committed';
    const attempt = current.paymentAttempts.find(
      (entry) => entry.razorpayOrderId === current.razorpayOrderId,
    );
    if (attempt) {
      attempt.status = 'paid';
      attempt.paymentId = payment.id;
    }
    current.orderHistory.push({
      event: 'payment_reconciled',
      from: 'pending',
      to: 'confirmed',
      actor: actorId,
      idempotencyKey: `payment:${payment.id}`,
    });
    current.paymentHistory.push({
      event: 'payment_captured_reconciled',
      status: 'paid',
      providerOrderId: current.razorpayOrderId,
      paymentId: payment.id,
      amount: current.totalAmount,
      actor: actorId,
      idempotencyKey: `payment:${payment.id}`,
    });
    await current.save({ session });
    return current;
  });
  return { order: confirmed, paid: true };
};

export const reconcileAdminPayment = asyncHandler(async (req, res) => {
  const result = await reconcileCapturedPayment(req.params.id, req.user._id);
  res.json({
    success: true,
    paid: result.paid,
    message: result.paid
      ? 'Provider payment confirmed and order inventory committed'
      : 'No captured payment exists at Razorpay; the unpaid order is unchanged',
    order: result.order,
  });
});

export const buildAdminOrderQuery = async (query) => {
  const search = String(query.search || '')
    .trim()
    .slice(0, 100);
  const filter = {};
  if (query.status && query.status !== 'all') filter.orderStatus = query.status;
  if (query.paymentStatus && query.paymentStatus !== 'all')
    filter.paymentStatus = query.paymentStatus;
  if (query.method && ['cod', 'razorpay'].includes(query.method))
    filter.paymentMethod = query.method;
  if (query.returnStatus && query.returnStatus !== 'all')
    filter['returnRequest.status'] = query.returnStatus === 'none' ? '' : query.returnStatus;
  if (search) {
    const expression = new RegExp(escapeRegex(search), 'i');
    const matchingUsers = await User.find({
      role: 'user',
      $or: [{ name: expression }, { email: expression }, { phone: expression }],
    })
      .select('_id')
      .limit(100)
      .lean();
    const or = [
      { orderNumber: expression },
      { 'items.name': expression },
      { 'address.fullName': expression },
      { 'address.phone': expression },
    ];
    if (matchingUsers.length) or.push({ user: { $in: matchingUsers.map((user) => user._id) } });
    filter.$or = or;
  }
  const sortOptions = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    amount_high: { totalAmount: -1, createdAt: -1 },
    amount_low: { totalAmount: 1, createdAt: -1 },
  };
  const sort = sortOptions[query.sort] || sortOptions.newest;
  return { filter, sort };
};

export const listAdminOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const { filter, sort } = await buildAdminOrderQuery(req.query);
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone isBlocked')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);
  res.json({
    success: true,
    orders,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});

export const getAdminOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'name email phone isBlocked')
    .lean();
  if (!order) throw new ApiError(404, 'Order not found');
  const inventory = await InventoryAdjustment.find({ order: order._id })
    .populate('product', 'name sku')
    .populate('actor', 'name email')
    .sort({ createdAt: 1 })
    .lean();
  res.json({ success: true, order, inventory });
});

export const updateAdminOrderStatus = asyncHandler(async (req, res) => {
  const nextStatus = String(req.body.status || '');
  const order = await withTransaction(async (session) => {
    const current = await Order.findById(req.params.id).session(session);
    if (!current) throw new ApiError(404, 'Order not found');
    const allowed = transitions[current.orderStatus];
    if (allowed !== nextStatus)
      throw new ApiError(
        409,
        'Status updates must follow: Confirmed → Shipped → Out for Delivery → Delivered',
      );
    const previous = current.orderStatus;
    current.orderStatus = nextStatus;
    current.orderHistory.push({
      event: 'admin_status_changed',
      from: previous,
      to: nextStatus,
      actor: req.user._id,
      note: String(req.body.note || '')
        .trim()
        .slice(0, 500),
    });
    if (
      nextStatus === 'delivered' &&
      current.paymentMethod === 'cod' &&
      current.paymentStatus === 'cod_due'
    ) {
      current.paymentStatus = 'paid';
      current.paymentHistory.push({
        event: 'cash_collected_on_delivery',
        status: 'paid',
        amount: current.totalAmount,
        actor: req.user._id,
      });
    }
    await current.save({ session });
    return current;
  });
  res.json({ success: true, message: `Order marked ${nextStatus.replaceAll('_', ' ')}`, order });
});

export const reviewReturnRequest = asyncHandler(async (req, res) => {
  const decision = String(req.body.decision || '');
  if (!['accepted', 'rejected'].includes(decision))
    throw new ApiError(422, 'Choose accept or reject');
  const order = await withTransaction(async (session) => {
    const current = await Order.findById(req.params.id).session(session);
    if (!current) throw new ApiError(404, 'Order not found');
    if (current.returnRequest.status !== 'requested')
      throw new ApiError(409, 'There is no return request waiting for review');
    const note = String(req.body.note || '')
      .trim()
      .slice(0, 500);
    current.returnRequest.status = decision;
    current.returnRequest.reviewedAt = new Date();
    current.returnRequest.reviewedBy = req.user._id;
    current.returnRequest.adminNote = note;
    current.orderHistory.push({
      event: `return_${decision}`,
      from: 'requested',
      to: decision,
      actor: req.user._id,
      note,
    });
    await current.save({ session });
    return current;
  });
  res.json({ success: true, message: `Return request ${decision}`, order });
});

const refundAtGateway = async (order, reason) => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)
    throw new ApiError(503, 'Razorpay refund is not configured on the server');
  if (order.refundId) {
    const gateway = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    const existingRefund = await gateway.refunds.fetch(order.refundId);
    if (['processed', 'pending'].includes(existingRefund.status)) return existingRefund;
    throw new ApiError(
      409,
      'Razorpay marked the existing refund failed. Review it in the Razorpay dashboard before another refund is created.',
    );
  }
  const authorization = Buffer.from(
    `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
  ).toString('base64');
  const response = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(order.razorpayPaymentId)}/refund`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authorization}`,
        'Content-Type': 'application/json',
        'X-Refund-Idempotency': order.refundIdempotencyKey,
      },
      body: JSON.stringify({
        amount: Math.round(order.totalAmount * 100),
        receipt:
          `${order.orderNumber}-${order.refundMethod === 'razorpay' ? 'refund' : 'return'}`.slice(
            0,
            40,
          ),
        notes: { orderNumber: order.orderNumber, reason: String(reason || '').slice(0, 200) },
      }),
    },
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new ApiError(
      502,
      data.error?.description || 'Razorpay could not process the refund. You can retry safely.',
    );
  if (!data.id || !['processed', 'pending'].includes(data.status))
    throw new ApiError(502, 'Razorpay did not return a valid refund status');
  return data;
};

const restoreOrderInventory = async (order, session, actorId, reason, operation) => {
  if (['released', 'returned'].includes(order.inventoryState)) return;
  if (order.inventoryState !== 'committed')
    throw new ApiError(409, 'Order inventory is not in a restockable state');
  for (const item of order.items) {
    await adjustInventory({
      productId: item.product,
      orderId: order._id,
      actorId,
      type: operation === 'return' ? 'return_restock' : 'cancellation_restock',
      stockDelta: item.quantity,
      reservedDelta: 0,
      idempotencyKey: `order:${order._id}:${operation}-restock:${item.product}`,
      reason,
      session,
    });
  }
};

const completeRefundFlow = async ({ orderId, actorId, mode, reason, confirmCashRefund }) => {
  if (mode === 'cancel') {
    const before = await Order.findById(orderId)
      .select('paymentMethod paymentStatus razorpayOrderId')
      .lean();
    if (
      before?.paymentMethod === 'razorpay' &&
      before.razorpayOrderId &&
      ['pending', 'failed'].includes(before.paymentStatus)
    ) {
      await reconcileCapturedPayment(orderId, actorId);
    }
  }
  const prepared = await withTransaction(async (session) => {
    const order = await Order.findById(orderId).session(session);
    if (!order) throw new ApiError(404, 'Order not found');
    const previousReturnStatus = order.returnRequest.status;
    if (
      mode === 'cancel' &&
      order.orderStatus === 'cancelled' &&
      (order.paymentMethod === 'cod' || order.refundStatus === 'processed')
    )
      return { order, done: true };
    if (
      mode === 'return' &&
      order.returnRequest.status === 'completed' &&
      order.refundStatus === 'processed'
    )
      return { order, done: true };
    if (mode === 'cancel' && !['pending', 'confirmed', 'cancelled'].includes(order.orderStatus))
      throw new ApiError(409, 'Only pending or confirmed orders can be cancelled');
    if (
      mode === 'return' &&
      !['accepted', 'processing', 'completed'].includes(order.returnRequest.status)
    )
      throw new ApiError(409, 'Accept the return request before completing it');

    if (order.paymentMethod === 'cod') {
      if (mode === 'return' && !confirmCashRefund)
        throw new ApiError(422, 'Confirm that the cash refund was handled outside the website');
      if (mode === 'cancel' && order.inventoryState === 'reserved') {
        for (const item of order.items)
          await adjustInventory({
            productId: item.product,
            orderId: order._id,
            actorId,
            type: 'reservation_released',
            stockDelta: 0,
            reservedDelta: -item.quantity,
            idempotencyKey: `order:${order._id}:admin-cancel-release:${item.product}`,
            reason: reason || 'Administrator cancelled unpaid order',
            session,
          });
      } else if (mode === 'cancel' && order.inventoryState === 'committed') {
        await restoreOrderInventory(
          order,
          session,
          actorId,
          reason || 'Administrator cancelled order',
          'cancel',
        );
      } else if (mode === 'return') {
        await restoreOrderInventory(
          order,
          session,
          actorId,
          reason || 'Accepted customer return',
          'return',
        );
      }
      if (mode === 'cancel') {
        const from = order.orderStatus;
        order.orderStatus = 'cancelled';
        order.cancelReason = String(reason || '')
          .trim()
          .slice(0, 300);
        order.inventoryState = 'released';
        order.orderHistory.push({
          event: 'admin_cancelled',
          from,
          to: 'cancelled',
          actor: actorId,
          note: order.cancelReason,
        });
      } else {
        order.returnRequest.status = 'completed';
        order.returnRequest.completedAt = new Date();
        order.inventoryState = 'returned';
        order.refundMethod = 'cash';
        order.refundStatus = 'processed';
        order.paymentStatus = 'refunded';
        order.orderHistory.push({
          event: 'return_completed',
          from: 'accepted',
          to: 'completed',
          actor: actorId,
          note: reason || 'Cash refund confirmed by admin',
        });
        order.paymentHistory.push({
          event: 'cash_refund_recorded',
          status: 'refunded',
          amount: order.totalAmount,
          reason: String(reason || '').slice(0, 300),
          actor: actorId,
        });
      }
      await order.save({ session });
      return { order, done: true };
    }

    if (order.paymentMethod === 'wallet') {
      if (order.paymentStatus !== 'paid')
        throw new ApiError(409, 'This wallet order is not eligible for a refund');
      await restoreOrderInventory(
        order,
        session,
        actorId,
        reason || (mode === 'cancel' ? 'Cancelled wallet order' : 'Accepted customer return'),
        mode === 'cancel' ? 'cancel' : 'return',
      );
      const { transaction } = await applyWalletTransaction({
        userId: order.user,
        type: 'credit',
        source: 'refund',
        amount: order.totalAmount,
        reason: String(reason || `${mode === 'cancel' ? 'Cancellation' : 'Return'} refund`).slice(
          0,
          300,
        ),
        orderId: order._id,
        actorId,
        idempotencyKey: `order:${order._id}:wallet-refund:${mode}`,
        session,
      });
      if (mode === 'cancel') {
        const from = order.orderStatus;
        order.orderStatus = 'cancelled';
        order.cancelReason = String(reason || '')
          .trim()
          .slice(0, 300);
        order.inventoryState = 'released';
        order.orderHistory.push({
          event: 'admin_cancelled_wallet_refund',
          from,
          to: 'cancelled',
          actor: actorId,
          note: order.cancelReason,
        });
      } else {
        order.returnRequest.status = 'completed';
        order.returnRequest.completedAt = new Date();
        order.inventoryState = 'returned';
        order.orderHistory.push({
          event: 'return_completed_wallet_refund',
          from: previousReturnStatus,
          to: 'completed',
          actor: actorId,
          note: String(reason || '').slice(0, 300),
        });
      }
      order.refundMethod = 'wallet';
      order.refundStatus = 'processed';
      order.paymentStatus = 'refunded';
      order.paymentHistory.push({
        event: 'wallet_refund_credited',
        status: 'refunded',
        amount: order.totalAmount,
        reason: String(reason || '').slice(0, 300),
        actor: actorId,
        idempotencyKey: transaction.idempotencyKey,
      });
      await order.save({ session });
      return { order, done: true };
    }

    if (
      mode === 'cancel' &&
      ['pending', 'failed'].includes(order.paymentStatus) &&
      !order.razorpayPaymentId
    ) {
      if (order.inventoryState === 'reserved') {
        for (const item of order.items)
          await adjustInventory({
            productId: item.product,
            orderId: order._id,
            actorId,
            type: 'reservation_released',
            stockDelta: 0,
            reservedDelta: -item.quantity,
            idempotencyKey: `order:${order._id}:admin-cancel-release:${item.product}`,
            reason: reason || 'Administrator cancelled unpaid online order',
            session,
          });
      }
      const from = order.orderStatus;
      order.orderStatus = 'cancelled';
      order.inventoryState = 'released';
      order.cancelReason = String(reason || '')
        .trim()
        .slice(0, 300);
      order.paymentAttempts.forEach((attempt) => {
        if (attempt.status === 'created') attempt.status = 'expired';
      });
      order.orderHistory.push({
        event: 'admin_cancelled_unpaid_order',
        from,
        to: 'cancelled',
        actor: actorId,
        note: order.cancelReason,
      });
      order.paymentHistory.push({
        event: 'unpaid_order_cancelled',
        status: order.paymentStatus,
        amount: order.totalAmount,
        reason: order.cancelReason,
        actor: actorId,
      });
      await order.save({ session });
      return { order, done: true };
    }

    if (order.paymentMethod !== 'razorpay' || !order.razorpayPaymentId)
      throw new ApiError(409, 'There is no captured Razorpay payment to refund');
    if (!['paid', 'refund_pending', 'refund_failed'].includes(order.paymentStatus))
      throw new ApiError(409, 'Only a captured payment can be refunded');
    if (order.refundStatus === 'processed') return { order, done: true };
    order.refundStatus = 'pending';
    order.paymentStatus = 'refund_pending';
    order.refundMethod = 'razorpay';
    order.refundIdempotencyKey ||= `securelens-refund-${order._id}-${mode}`;
    if (mode === 'return') order.returnRequest.status = 'processing';
    order.paymentHistory.push({
      event: 'refund_requested',
      status: 'refund_pending',
      paymentId: order.razorpayPaymentId,
      amount: order.totalAmount,
      reason: String(reason || '').slice(0, 300),
      actor: actorId,
      idempotencyKey: order.refundIdempotencyKey,
    });
    await order.save({ session });
    return { order, done: false };
  });
  if (prepared.done) return prepared.order;

  let refund;
  try {
    refund = await refundAtGateway(prepared.order, reason);
  } catch (error) {
    await withTransaction(async (session) => {
      const order = await Order.findById(orderId).session(session);
      if (!order || order.refundStatus === 'processed') return;
      order.refundStatus = 'failed';
      order.paymentStatus = 'refund_failed';
      if (mode === 'return') order.returnRequest.status = 'accepted';
      order.paymentHistory.push({
        event: 'refund_failed',
        status: 'refund_failed',
        paymentId: order.razorpayPaymentId,
        amount: order.totalAmount,
        reason: String(error.message || 'Refund failed').slice(0, 300),
        actor: actorId,
        idempotencyKey: order.refundIdempotencyKey,
      });
      await order.save({ session });
    });
    throw error;
  }

  return withTransaction(async (session) => {
    const order = await Order.findById(orderId).session(session);
    if (!order) throw new ApiError(404, 'Order not found');
    if (order.refundStatus === 'processed') return order;
    if (mode === 'cancel') {
      await restoreOrderInventory(
        order,
        session,
        actorId,
        reason || 'Refunded cancellation',
        'cancel',
      );
      const from = order.orderStatus;
      order.orderStatus = 'cancelled';
      order.inventoryState = 'released';
      order.cancelReason = String(reason || '')
        .trim()
        .slice(0, 300);
      order.orderHistory.push({
        event: 'admin_cancelled_and_refunded',
        from,
        to: 'cancelled',
        actor: actorId,
        note: order.cancelReason,
      });
    } else {
      await restoreOrderInventory(
        order,
        session,
        actorId,
        reason || 'Refunded customer return',
        'return',
      );
      order.returnRequest.status = 'completed';
      order.returnRequest.completedAt = new Date();
      order.inventoryState = 'returned';
      order.orderHistory.push({
        event: 'return_completed_and_refunded',
        from: 'processing',
        to: 'completed',
        actor: actorId,
        note: String(reason || '').slice(0, 300),
      });
    }
    order.refundStatus = refund.status === 'processed' ? 'processed' : 'pending';
    order.paymentStatus = refund.status === 'processed' ? 'refunded' : 'refund_pending';
    order.refundId = refund.id;
    order.paymentHistory.push({
      event: 'razorpay_refund_result',
      status: order.paymentStatus,
      paymentId: order.razorpayPaymentId,
      refundId: refund.id,
      amount: order.totalAmount,
      reason: String(reason || '').slice(0, 300),
      actor: actorId,
      idempotencyKey: order.refundIdempotencyKey,
    });
    await order.save({ session });
    return order;
  });
};

export const cancelAdminOrder = asyncHandler(async (req, res) => {
  const order = await completeRefundFlow({
    orderId: req.params.id,
    actorId: req.user._id,
    mode: 'cancel',
    reason: req.body.reason,
  });
  res.json({
    success: true,
    message:
      order.refundStatus === 'pending'
        ? 'Refund is pending with Razorpay; retry from this order if needed.'
        : 'Order cancelled and inventory reconciled',
    order,
  });
});

export const completeReturn = asyncHandler(async (req, res) => {
  const order = await completeRefundFlow({
    orderId: req.params.id,
    actorId: req.user._id,
    mode: 'return',
    reason: req.body.reason || req.body.note,
    confirmCashRefund: req.body.confirmCashRefund === true,
  });
  res.json({
    success: true,
    message:
      order.refundStatus === 'pending'
        ? 'Return accepted; Razorpay refund is pending.'
        : 'Return completed and inventory reconciled',
    order,
  });
});

export const retryRefund = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .select('returnRequest orderStatus paymentStatus refundStatus paymentMethod')
    .lean();
  if (!order || !['refund_failed', 'refund_pending'].includes(order.paymentStatus))
    throw new ApiError(409, 'There is no failed or pending refund to retry');
  const mode = order.returnRequest?.status ? 'return' : 'cancel';
  const updated = await completeRefundFlow({
    orderId: req.params.id,
    actorId: req.user._id,
    mode,
    reason: req.body.reason,
  });
  res.json({ success: true, message: 'Refund retry processed', order: updated });
});

export const recordPaymentHistory = asyncHandler(async (req, res) => {
  const event = String(req.body.event || 'admin_note').slice(0, 80);
  const order = await withTransaction(async (session) => {
    const current = await Order.findById(req.params.id).session(session);
    if (!current) throw new ApiError(404, 'Order not found');
    current.paymentHistory.push({
      event,
      status: current.paymentStatus,
      amount: current.totalAmount,
      reason: String(req.body.note || '')
        .trim()
        .slice(0, 300),
      actor: req.user._id,
      idempotencyKey: String(req.body.idempotencyKey || crypto.randomUUID()).slice(0, 100),
    });
    await current.save({ session });
    return current;
  });
  res.json({ success: true, order });
});
