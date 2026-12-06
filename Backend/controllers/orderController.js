import crypto from 'node:crypto';
import PDFDocument from 'pdfkit';
import Razorpay from 'razorpay';
import Address from '../models/Address.js';
import Cart from '../models/Cart.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Wallet from '../models/Wallet.js';
import ApiError from '../utils/ApiError.js';
import { priceCoupon } from '../utils/couponPricing.js';
import adjustInventory from '../utils/adjustInventory.js';
import withTransaction from '../utils/withTransaction.js';
import applyWalletTransaction from '../utils/walletLedger.js';
import asyncHandler from '../utils/asyncHandler.js';

const MAX_QUANTITY = 10;
const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const makeOrderNumber = () =>
  `SL-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
const razorpayReady = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
const getGateway = () => {
  if (!razorpayReady())
    throw new ApiError(
      503,
      'Online payments are not configured yet. Choose Cash on Delivery or contact the store administrator.',
    );
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

const checkoutItems = async (cart, session) => {
  if (!cart?.items?.length) throw new ApiError(400, 'Your cart is empty');
  const items = [];
  for (const entry of cart.items) {
    const productQuery = Product.findOne({
      _id: entry.product,
      isDeleted: false,
      status: 'published',
    });
    if (session) productQuery.session(session);
    const product = await productQuery.lean();
    if (!product)
      throw new ApiError(
        409,
        'A product in your cart is no longer available. Update your cart and try again.',
      );
    if (!Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > MAX_QUANTITY) {
      throw new ApiError(400, `Each product quantity must be between 1 and ${MAX_QUANTITY}`);
    }
    const availableStock = Number(product.stock || 0) - Number(product.reservedStock || 0);
    if (availableStock < entry.quantity)
      throw new ApiError(409, `Only ${availableStock} of ${product.name} remain in stock`);
    if (roundMoney(entry.priceAtAdd) !== roundMoney(product.price)) {
      throw new ApiError(
        409,
        `The price of ${product.name} changed. Accept the current price in your cart before checkout.`,
      );
    }
    const categoryQuery = Category.findOne({ _id: product.category, isDeleted: false }).select(
      '_id',
    );
    if (session) categoryQuery.session(session);
    const category = await categoryQuery;
    if (!category) throw new ApiError(409, `${product.name} is no longer available`);
    items.push({
      product: product._id,
      category: product.category,
      name: product.name,
      sku: product.sku || '',
      image: product.images?.[0] || '',
      quantity: entry.quantity,
      unitPrice: roundMoney(product.price),
      lineTotal: roundMoney(product.price * entry.quantity),
    });
  }
  return items;
};

const publicPayment = (order, gatewayOrderId = order.razorpayOrderId) => ({
  keyId: process.env.RAZORPAY_KEY_ID,
  orderId: gatewayOrderId,
  amount: Math.round(order.totalAmount * 100),
  currency: order.currency,
  name: 'SecureLens',
  description: `Order ${order.orderNumber}`,
});

export const paymentOptions = asyncHandler(async (req, res) => {
  const wallet = await Wallet.findOne({ user: req.user._id }).select('balance').lean();
  res.json({
    success: true,
    paymentOptions: { cod: true, razorpay: razorpayReady(), wallet: Number(wallet?.balance || 0) },
  });
});

const orderForUser = async (orderId, userId) => {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order) throw new ApiError(404, 'Order not found');
  return order;
};

export const createOrder = asyncHandler(async (req, res) => {
  const paymentMethod = req.body.paymentMethod;
  if (!['cod', 'razorpay', 'wallet'].includes(paymentMethod))
    throw new ApiError(422, 'Choose Cash on Delivery, Razorpay, or wallet');
  const idempotencyKey = String(req.body.idempotencyKey || crypto.randomUUID()).trim();
  if (idempotencyKey) {
    const existing = await Order.findOne({ user: req.user._id, idempotencyKey });
    if (existing) {
      return res.status(200).json({
        success: true,
        order: existing,
        payment:
          existing.paymentMethod === 'razorpay' &&
          existing.orderStatus === 'pending' &&
          ['pending', 'failed'].includes(existing.paymentStatus)
            ? publicPayment(existing)
            : null,
      });
    }
  }
  if (paymentMethod === 'razorpay' && !razorpayReady()) {
    throw new ApiError(
      503,
      'Online payments are not configured. Add Razorpay test keys in Backend/.env, or choose Cash on Delivery.',
    );
  }

  const address = await Address.findOne({ _id: req.body.addressId, user: req.user._id }).lean();
  if (!address) throw new ApiError(400, 'Select a saved delivery address or add a new one');
  const preflightCart = await Cart.findOne({ user: req.user._id });
  const preflightItems = await checkoutItems(preflightCart);
  const preflightSubtotal = roundMoney(
    preflightItems.reduce((sum, item) => sum + item.lineTotal, 0),
  );
  const couponCode = String(req.body.couponCode || '')
    .trim()
    .toUpperCase();
  const preflightCoupon = couponCode ? await priceCoupon(couponCode, preflightSubtotal) : null;
  const expectedAmount = preflightCoupon?.totalAmount ?? preflightSubtotal;
  if (paymentMethod === 'wallet' && expectedAmount <= 0)
    throw new ApiError(400, 'No payment is due. Choose Cash on Delivery to place this order.');
  if (paymentMethod === 'wallet') {
    const wallet = await Wallet.findOne({ user: req.user._id }).select('balance').lean();
    if (Number(wallet?.balance || 0) < expectedAmount)
      throw new ApiError(409, 'Your wallet balance is not enough. Choose another payment method.');
  }
  if (paymentMethod === 'razorpay' && expectedAmount <= 0) {
    throw new ApiError(
      400,
      'This coupon covers the full order. Choose Cash on Delivery to place it.',
    );
  }
  const orderNumber = makeOrderNumber();
  // The gateway call is intentionally outside MongoDB's transaction. The transaction below
  // re-reads the cart and stock and rejects if the authoritative payable amount changed.
  const gatewayOrder =
    paymentMethod === 'razorpay'
      ? await getGateway().orders.create({
          amount: Math.round(expectedAmount * 100),
          currency: 'INR',
          receipt: orderNumber,
          notes: { orderNumber },
        })
      : null;

  const order = await withTransaction(async (session) => {
    const duplicate = await Order.findOne({ user: req.user._id, idempotencyKey }).session(session);
    if (duplicate) return duplicate;
    const currentAddress = await Address.findOne({ _id: req.body.addressId, user: req.user._id })
      .session(session)
      .lean();
    if (!currentAddress)
      throw new ApiError(400, 'Select a saved delivery address or add a new one');
    const cart = await Cart.findOne({ user: req.user._id }).session(session);
    const items = await checkoutItems(cart, session);
    const subtotal = roundMoney(items.reduce((sum, item) => sum + item.lineTotal, 0));
    const currentCoupon = couponCode ? await priceCoupon(couponCode, subtotal, session) : null;
    const totalAmount = currentCoupon?.totalAmount ?? subtotal;
    if (totalAmount !== expectedAmount)
      throw new ApiError(409, 'Cart or coupon total changed. Refresh checkout and try again.');
    const now = new Date();
    const [created] = await Order.create(
      [
        {
          orderNumber,
          idempotencyKey,
          user: req.user._id,
          items: items.map(({ category, ...item }) => item),
          address: {
            label: currentAddress.label,
            fullName: currentAddress.fullName,
            company: currentAddress.company,
            phone: currentAddress.phone,
            line1: currentAddress.line1,
            line2: currentAddress.line2,
            landmark: currentAddress.landmark,
            city: currentAddress.city,
            state: currentAddress.state,
            pincode: currentAddress.pincode,
          },
          currency: 'INR',
          subtotal,
          shippingAmount: 0,
          taxAmount: 0,
          totalAmount,
          coupon: currentCoupon
            ? {
                code: currentCoupon.coupon.code,
                discountType: currentCoupon.coupon.discountType,
                discountValue: currentCoupon.coupon.discountValue,
                discountAmount: currentCoupon.discountAmount,
              }
            : undefined,
          paymentMethod,
          paymentStatus:
            paymentMethod === 'cod' ? 'cod_due' : paymentMethod === 'wallet' ? 'paid' : 'pending',
          orderStatus: paymentMethod === 'razorpay' ? 'pending' : 'confirmed',
          inventoryState: paymentMethod === 'razorpay' ? 'reserved' : 'committed',
          razorpayOrderId: gatewayOrder?.id || '',
          paymentAttempts: gatewayOrder
            ? [{ razorpayOrderId: gatewayOrder.id, status: 'created' }]
            : [],
          orderHistory: [
            {
              event: 'order_created',
              from: '',
              to: paymentMethod === 'razorpay' ? 'pending' : 'confirmed',
              actor: req.user._id,
              createdAt: now,
            },
          ],
          paymentHistory: [
            {
              event:
                paymentMethod === 'wallet' ? 'wallet_payment_debited' : 'payment_session_created',
              status:
                paymentMethod === 'cod'
                  ? 'cod_due'
                  : paymentMethod === 'wallet'
                    ? 'paid'
                    : 'pending',
              providerOrderId: gatewayOrder?.id || '',
              amount: totalAmount,
              actor: req.user._id,
              createdAt: now,
            },
          ],
        },
      ],
      { session },
    );

    if (paymentMethod === 'wallet') {
      await applyWalletTransaction({
        userId: req.user._id,
        type: 'debit',
        source: 'order_payment',
        amount: totalAmount,
        reason: `Payment for order ${created.orderNumber}`,
        orderId: created._id,
        idempotencyKey: `order:${created._id}:wallet-payment`,
        session,
      });
      created.paymentHistory[0].idempotencyKey = `order:${created._id}:wallet-payment`;
      await created.save({ session });
    }

    for (const item of items) {
      await adjustInventory({
        productId: item.product,
        orderId: created._id,
        actorId: req.user._id,
        type: paymentMethod === 'razorpay' ? 'reservation_created' : 'sale_committed',
        stockDelta: paymentMethod === 'razorpay' ? 0 : -item.quantity,
        reservedDelta: paymentMethod === 'razorpay' ? item.quantity : 0,
        idempotencyKey: `order:${created._id}:initial:${item.product}`,
        reason:
          paymentMethod === 'razorpay'
            ? 'Online order awaiting payment'
            : paymentMethod === 'wallet'
              ? 'Wallet order payment confirmed'
              : 'Cash on delivery order confirmed',
        session,
      });
    }
    cart.items = [];
    await cart.save({ session });
    return created;
  });

  res.status(201).json({
    success: true,
    message:
      paymentMethod === 'cod'
        ? 'Order placed. Pay cash when it arrives.'
        : paymentMethod === 'wallet'
          ? 'Order placed and paid with your wallet.'
          : 'Order created. Continue to secure payment.',
    order,
    payment:
      paymentMethod === 'razorpay' && order.paymentStatus !== 'paid' ? publicPayment(order) : null,
  });
});

export const listOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 8));
  const search = String(req.query.search || '')
    .trim()
    .slice(0, 80);
  const filter = { user: req.user._id };
  if (search) {
    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { orderNumber: { $regex: safeSearch, $options: 'i' } },
      { 'items.name': { $regex: safeSearch, $options: 'i' } },
    ];
  }
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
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

export const getOrder = asyncHandler(async (req, res) => {
  const order = await orderForUser(req.params.id, req.user._id);
  res.json({ success: true, order });
});

export const retryPayment = asyncHandler(async (req, res) => {
  const order = await orderForUser(req.params.id, req.user._id);
  if (!razorpayReady()) throw new ApiError(503, 'Online payments are not configured yet.');
  if (order.paymentMethod !== 'razorpay')
    throw new ApiError(400, 'This order does not use online payment');
  if (order.paymentStatus === 'paid') throw new ApiError(409, 'This order has already been paid');
  if (order.orderStatus !== 'pending')
    throw new ApiError(409, 'This order cannot be paid in its current status');
  if (!order.razorpayOrderId)
    throw new ApiError(409, 'There is no online payment session to retry. Contact support.');
  const activeAttempt = order.paymentAttempts.find(
    (entry) => entry.razorpayOrderId === order.razorpayOrderId,
  );
  if (!activeAttempt)
    throw new ApiError(409, 'There is no online payment session to retry. Contact support.');
  activeAttempt.status = 'created';
  activeAttempt.failureReason = '';
  order.paymentStatus = 'pending';
  await order.save();
  res.status(201).json({ success: true, order, payment: publicPayment(order) });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  if (!razorpayReady()) throw new ApiError(503, 'Online payments are not configured yet');
  const order = await orderForUser(req.params.id, req.user._id);
  const {
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = req.body;
  const attempt = order.paymentAttempts.find((entry) => entry.razorpayOrderId === razorpayOrderId);
  if (!attempt) throw new ApiError(400, 'Payment does not belong to this order');
  if (order.paymentStatus === 'paid' && order.razorpayPaymentId === paymentId) {
    return res.json({ success: true, alreadyPaid: true, order });
  }
  if (order.paymentStatus === 'paid')
    throw new ApiError(409, 'This order already has a verified payment');
  if (order.orderStatus === 'cancelled') throw new ApiError(409, 'This order has been cancelled');
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${paymentId}`)
    .digest();
  let received;
  try {
    received = Buffer.from(String(signature || ''), 'hex');
  } catch {
    received = Buffer.alloc(0);
  }
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
    throw new ApiError(400, 'Payment verification failed. Your order remains unpaid.');
  }
  const gateway = getGateway();
  let payment = await gateway.payments.fetch(paymentId);
  if (
    payment.order_id !== razorpayOrderId ||
    Number(payment.amount) !== Math.round(order.totalAmount * 100) ||
    payment.currency !== order.currency
  ) {
    throw new ApiError(400, 'Payment details do not match this order');
  }
  if (payment.status === 'authorized') {
    payment = await gateway.payments.capture(
      paymentId,
      Math.round(order.totalAmount * 100),
      order.currency,
    );
  }
  if (payment.status !== 'captured')
    throw new ApiError(409, 'Razorpay has not marked this payment as captured');

  const confirmedOrder = await withTransaction(async (session) => {
    const current = await Order.findOne({ _id: order._id, user: req.user._id }).session(session);
    if (!current) throw new ApiError(404, 'Order not found');
    if (current.paymentStatus === 'paid' && current.razorpayPaymentId === paymentId) return current;
    if (current.paymentStatus === 'paid')
      throw new ApiError(409, 'This order already has a verified payment');
    if (current.orderStatus !== 'pending' || current.razorpayOrderId !== razorpayOrderId) {
      throw new ApiError(409, 'This payment attempt is no longer active');
    }
    const currentAttempt = current.paymentAttempts.find(
      (entry) => entry.razorpayOrderId === razorpayOrderId,
    );
    if (!currentAttempt) throw new ApiError(409, 'Payment attempt not found');
    for (const item of current.items) {
      await adjustInventory({
        productId: item.product,
        orderId: current._id,
        actorId: req.user._id,
        type: 'sale_committed',
        stockDelta: -item.quantity,
        reservedDelta: -item.quantity,
        idempotencyKey: `order:${current._id}:payment:${paymentId}:${item.product}`,
        reason: 'Razorpay payment verified and captured',
        session,
      });
    }
    currentAttempt.status = 'paid';
    currentAttempt.paymentId = paymentId;
    current.paymentStatus = 'paid';
    current.razorpayOrderId = razorpayOrderId;
    current.razorpayPaymentId = paymentId;
    current.orderStatus = 'confirmed';
    current.inventoryState = 'committed';
    current.orderHistory.push({
      event: 'payment_confirmed',
      from: 'pending',
      to: 'confirmed',
      actor: req.user._id,
      idempotencyKey: `payment:${paymentId}`,
    });
    current.paymentHistory.push({
      event: 'payment_captured',
      status: 'paid',
      providerOrderId: razorpayOrderId,
      paymentId,
      amount: current.totalAmount,
      actor: req.user._id,
      idempotencyKey: `payment:${paymentId}`,
    });
    current.paymentAttempts.forEach((entry) => {
      if (entry.razorpayOrderId !== razorpayOrderId && entry.status === 'created')
        entry.status = 'expired';
    });
    await current.save({ session });
    return current;
  });
  res.json({
    success: true,
    message: 'Payment verified and order confirmed',
    order: confirmedOrder,
  });
});

export const markPaymentFailure = asyncHandler(async (req, res) => {
  const order = await orderForUser(req.params.id, req.user._id);
  if (order.paymentStatus === 'paid') return res.json({ success: true, order });
  const attempt = order.paymentAttempts.find(
    (entry) => entry.razorpayOrderId === req.body.razorpayOrderId,
  );
  if (attempt && attempt.status === 'created') {
    attempt.status = 'failed';
    attempt.failureReason = String(req.body.reason || 'Payment was not completed').slice(0, 200);
    order.paymentStatus = 'failed';
    order.paymentHistory.push({
      event: 'payment_attempt_failed',
      status: 'failed',
      providerOrderId: attempt.razorpayOrderId,
      reason: attempt.failureReason,
    });
    await order.save();
  }
  res.json({ success: true, message: 'Payment attempt recorded', order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await withTransaction(async (session) => {
    const current = await Order.findOne({ _id: req.params.id, user: req.user._id }).session(
      session,
    );
    if (!current) throw new ApiError(404, 'Order not found');
    if (!['pending', 'confirmed'].includes(current.orderStatus))
      throw new ApiError(409, 'This order can no longer be cancelled');
    if (
      current.paymentMethod === 'razorpay' &&
      !['pending', 'failed'].includes(current.paymentStatus)
    ) {
      throw new ApiError(
        409,
        'This online order has payment or refund activity. Ask the administrator to resolve it.',
      );
    }
    if (current.inventoryState === 'released') return current;
    for (const item of current.items) {
      await adjustInventory({
        productId: item.product,
        orderId: current._id,
        actorId: req.user._id,
        type:
          current.inventoryState === 'committed' ? 'cancellation_restock' : 'reservation_released',
        stockDelta: current.inventoryState === 'committed' ? item.quantity : 0,
        reservedDelta: current.inventoryState === 'reserved' ? -item.quantity : 0,
        idempotencyKey: `order:${current._id}:customer-cancel:${item.product}`,
        reason: 'Customer cancelled an eligible order',
        session,
      });
    }
    const from = current.orderStatus;
    current.orderStatus = 'cancelled';
    current.inventoryState = 'released';
    current.cancelReason = String(req.body.reason || '')
      .trim()
      .slice(0, 300);
    current.paymentAttempts.forEach((attempt) => {
      if (attempt.status === 'created') attempt.status = 'expired';
    });
    current.orderHistory.push({
      event: 'customer_cancelled',
      from,
      to: 'cancelled',
      actor: req.user._id,
      note: current.cancelReason,
    });
    if (current.paymentMethod === 'wallet' && current.paymentStatus === 'paid') {
      const { transaction } = await applyWalletTransaction({
        userId: current.user,
        type: 'credit',
        source: 'refund',
        amount: current.totalAmount,
        reason: `Refund for cancelled order ${current.orderNumber}`,
        orderId: current._id,
        actorId: req.user._id,
        idempotencyKey: `order:${current._id}:wallet-refund:cancel`,
        session,
      });
      current.refundMethod = 'wallet';
      current.refundStatus = 'processed';
      current.paymentStatus = 'refunded';
      current.paymentHistory.push({
        event: 'wallet_refund_credited',
        status: 'refunded',
        amount: current.totalAmount,
        reason: 'Refund for cancelled order',
        actor: req.user._id,
        idempotencyKey: transaction.idempotencyKey,
      });
    }
    await current.save({ session });
    return current;
  });
  res.json({ success: true, message: 'Order cancelled', order });
});

export const requestReturn = asyncHandler(async (req, res) => {
  const order = await orderForUser(req.params.id, req.user._id);
  if (order.orderStatus !== 'delivered')
    throw new ApiError(409, 'Returns can only be requested for delivered orders');
  if (order.returnRequest.status)
    throw new ApiError(409, 'A return request has already been submitted for this order');
  const reason = String(req.body.reason || '').trim();
  if (reason.length < 5 || reason.length > 500)
    throw new ApiError(422, 'Return reason must be between 5 and 500 characters');
  order.returnRequest = { reason, status: 'requested', requestedAt: new Date() };
  order.orderHistory.push({
    event: 'return_requested',
    from: 'delivered',
    to: 'return_requested',
    actor: req.user._id,
    note: reason,
  });
  await order.save();
  res.status(201).json({ success: true, message: 'Return request submitted', order });
});

export const downloadInvoice = asyncHandler(async (req, res) => {
  const order = await orderForUser(req.params.id, req.user._id);
  const filename = `${order.orderNumber}-invoice.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  const doc = new PDFDocument({ size: 'A4', margin: 48, bufferPages: true });
  doc.pipe(res);
  const navy = '#14213f';
  doc.font('Helvetica-Bold').fontSize(24).fillColor(navy).text('SecureLens', { continued: true });
  doc.font('Helvetica').fontSize(11).fillColor('#68738a').text('  |  INVOICE');
  doc.moveDown(1.4);
  doc.font('Helvetica-Bold').fontSize(16).fillColor(navy).text('Order invoice');
  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor('#3c465a')
    .text(`Order ID: ${order.orderNumber}`)
    .text(`Order date: ${new Date(order.createdAt).toLocaleString('en-IN')}`)
    .text(
      `Payment: ${order.paymentMethod === 'cod' ? 'Cash on Delivery' : order.paymentMethod === 'wallet' ? 'SecureLens Wallet' : 'Razorpay'} · ${order.paymentStatus}`,
    )
    .text(`Status: ${order.orderStatus.replaceAll('_', ' ')}`);
  doc.moveDown();
  doc.font('Helvetica-Bold').fontSize(11).fillColor(navy).text('Deliver to');
  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor('#3c465a')
    .text(order.address.fullName)
    .text(order.address.phone)
    .text(
      [
        order.address.line1,
        order.address.line2,
        order.address.landmark,
        order.address.city,
        order.address.state,
        order.address.pincode,
      ]
        .filter(Boolean)
        .join(', '),
    );
  doc.moveDown(1.3);
  const left = 48;
  const right = 547;
  let y = doc.y;
  doc.rect(left, y, right - left, 25).fill('#eef2fb');
  doc
    .fillColor(navy)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('PRODUCT', left + 8, y + 8, { width: 260 })
    .text('QTY', left + 300, y + 8, { width: 35, align: 'right' })
    .text('PRICE', left + 348, y + 8, { width: 70, align: 'right' })
    .text('TOTAL', left + 424, y + 8, { width: 66, align: 'right' });
  y += 25;
  order.items.forEach((item) => {
    const rowHeight = 34;
    doc
      .moveTo(left, y + rowHeight)
      .lineTo(right, y + rowHeight)
      .strokeColor('#e6eaf1')
      .stroke();
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#29354c')
      .text(item.name, left + 8, y + 8, { width: 275 })
      .text(String(item.quantity), left + 300, y + 8, { width: 35, align: 'right' })
      .text(`INR ${item.unitPrice.toFixed(2)}`, left + 348, y + 8, { width: 70, align: 'right' })
      .text(`INR ${item.lineTotal.toFixed(2)}`, left + 424, y + 8, { width: 66, align: 'right' });
    y += rowHeight;
    if (y > 680) {
      doc.addPage();
      y = 48;
    }
  });
  y += 12;
  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor('#3c465a')
    .text(`Subtotal  INR ${order.subtotal.toFixed(2)}`, left, y, {
      width: right - left,
      align: 'right',
    });
  doc.text(
    `Shipping  ${order.shippingAmount === 0 ? 'FREE' : `INR ${order.shippingAmount.toFixed(2)}`}`,
    left,
    y + 18,
    { width: right - left, align: 'right' },
  );
  doc.text(
    `Tax  ${order.taxAmount === 0 ? 'Included / not charged' : `INR ${order.taxAmount.toFixed(2)}`}`,
    left,
    y + 36,
    { width: right - left, align: 'right' },
  );
  let totalOffset = 62;
  if (order.coupon?.discountAmount) {
    doc.text(
      `Coupon ${order.coupon.code}  - INR ${order.coupon.discountAmount.toFixed(2)}`,
      left,
      y + 54,
      { width: right - left, align: 'right' },
    );
    doc
      .moveTo(left, y + 76)
      .lineTo(right, y + 76)
      .strokeColor('#dce3ee')
      .stroke();
    totalOffset = 80;
  } else {
    doc
      .moveTo(left, y + 58)
      .lineTo(right, y + 58)
      .strokeColor('#dce3ee')
      .stroke();
  }
  doc
    .font('Helvetica-Bold')
    .fontSize(13)
    .fillColor(navy)
    .text(`TOTAL  INR ${order.totalAmount.toFixed(2)}`, left, y + totalOffset, {
      width: right - left,
      align: 'right',
    });
  doc.moveDown(6);
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor('#778197')
    .text('Thank you for choosing SecureLens. This invoice was generated electronically.', {
      align: 'center',
    });
  doc.end();
});
