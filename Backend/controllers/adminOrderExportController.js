import PDFDocument from 'pdfkit';
import Order from '../models/Order.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildAdminOrderQuery } from './adminOrderController.js';
import { createXlsxWorkbook } from '../utils/xlsxWorkbook.js';

const asText = (value, fallback = '') => (value == null ? fallback : String(value));
const money = (value) => `INR ${Number(value || 0).toFixed(2)}`;
const dateText = (value) =>
  value ? new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '';
const formatStatus = (value) => asText(value).replaceAll('_', ' ');

const getAddress = (address = {}) =>
  [address.line1, address.line2, address.landmark, address.city, address.state, address.pincode]
    .filter(Boolean)
    .join(', ');

const setDownloadHeaders = (res, type, filename) => {
  res.set({
    'Content-Type': type,
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });
};

const getExportDate = () => new Date().toISOString().slice(0, 10);

const getOrders = async (query) => {
  const { filter, sort } = await buildAdminOrderQuery(query);
  return Order.find(filter).populate('user', 'name email phone').sort(sort).lean();
};

const createPdf = (orders, query) =>
  new Promise((resolve, reject) => {
    const document = new PDFDocument({ size: 'A4', margin: 42, bufferPages: false });
    const chunks = [];
    document.on('data', (chunk) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);

    const pageBottom = () => document.page.height - document.page.margins.bottom;
    const ensureSpace = (height = 24) => {
      if (document.y + height > pageBottom()) document.addPage();
    };
    const writeLine = (label, value) => {
      ensureSpace(20);
      document.font('Helvetica-Bold').text(`${label}: `, { continued: true });
      document.font('Helvetica').text(asText(value, '—'));
    };

    document
      .font('Helvetica-Bold')
      .fontSize(20)
      .fillColor('#17233f')
      .text('SecureLens orders report');
    document.moveDown(0.3);
    document.font('Helvetica').fontSize(9).fillColor('#526078');
    document.text(`Generated: ${dateText(new Date())}`);
    document.text(`Orders included: ${orders.length}`);
    document.text(
      `Order value total: ${money(orders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0))}`,
    );
    const filterSummary = [
      query.search ? `Search: ${query.search}` : '',
      query.status && query.status !== 'all' ? `Status: ${formatStatus(query.status)}` : '',
      query.paymentStatus && query.paymentStatus !== 'all'
        ? `Payment: ${formatStatus(query.paymentStatus)}`
        : '',
      query.method && query.method !== 'all' ? `Method: ${formatStatus(query.method)}` : '',
      query.returnStatus && query.returnStatus !== 'all'
        ? `Return: ${formatStatus(query.returnStatus)}`
        : '',
    ].filter(Boolean);
    document.text(`Filters: ${filterSummary.length ? filterSummary.join(' | ') : 'All orders'}`);
    document.moveDown(1);

    if (!orders.length) {
      document.fontSize(11).fillColor('#17233f').text('No orders match the selected filters.');
      document.end();
      return;
    }

    for (const order of orders) {
      ensureSpace(105);
      document.moveTo(42, document.y).lineTo(553, document.y).strokeColor('#d8deea').stroke();
      document.moveDown(0.55);
      document.font('Helvetica-Bold').fontSize(12).fillColor('#17233f');
      document.text(`${asText(order.orderNumber, 'Order')}  |  ${dateText(order.createdAt)}`);
      document.font('Helvetica').fontSize(9).fillColor('#273552');
      writeLine('Order ID', order._id);
      writeLine('Customer', order.user?.name || order.address?.fullName);
      writeLine('Customer email', order.user?.email);
      writeLine('Customer phone', order.user?.phone || order.address?.phone);
      writeLine('Order status', formatStatus(order.orderStatus));
      writeLine(
        'Payment',
        `${formatStatus(order.paymentMethod)} / ${formatStatus(order.paymentStatus)}`,
      );
      writeLine('Delivery address', getAddress(order.address));
      ensureSpace(25);
      document.moveDown(0.3).font('Helvetica-Bold').text('Items');
      document.font('Helvetica');
      for (const item of order.items || []) {
        ensureSpace(20);
        const sku = item.sku ? ` | SKU ${item.sku}` : '';
        document.text(
          `- ${asText(item.name, 'Product')}${sku} | ${Number(item.quantity || 0)} x ${money(item.unitPrice)} = ${money(item.lineTotal)}`,
          { indent: 10 },
        );
      }
      document.moveDown(0.25);
      writeLine('Subtotal', money(order.subtotal));
      writeLine('Shipping', money(order.shippingAmount));
      writeLine('Tax', money(order.taxAmount));
      if (order.coupon?.code)
        writeLine(`Coupon (${order.coupon.code})`, `-${money(order.coupon.discountAmount)}`);
      writeLine('Payable total', money(order.totalAmount));
      if (order.cancelReason) writeLine('Cancellation reason', order.cancelReason);
      if (order.returnRequest?.status)
        writeLine(
          'Return request',
          `${formatStatus(order.returnRequest.status)}${order.returnRequest.reason ? ` - ${order.returnRequest.reason}` : ''}`,
        );
      document.moveDown(0.8);
    }

    document.end();
  });

export const exportAdminOrders = asyncHandler(async (req, res) => {
  const orders = await getOrders(req.query);
  const date = getExportDate();

  if (req.params.format === 'pdf') {
    const report = await createPdf(orders, req.query);
    setDownloadHeaders(res, 'application/pdf', `securelens-orders-${date}.pdf`);
    return res.send(report);
  }

  const orderRows = [];
  const itemRows = [];
  for (const order of orders) {
    const address = order.address || {};
    orderRows.push({
      orderNumber: asText(order.orderNumber),
      orderId: asText(order._id),
      orderDate: dateText(order.createdAt),
      customerName: asText(order.user?.name || address.fullName),
      customerEmail: asText(order.user?.email),
      customerPhone: asText(order.user?.phone || address.phone),
      orderStatus: formatStatus(order.orderStatus),
      paymentMethod: formatStatus(order.paymentMethod),
      paymentStatus: formatStatus(order.paymentStatus),
      itemSummary: (order.items || [])
        .map((item) => `${asText(item.name)} x ${Number(item.quantity || 0)}`)
        .join('; '),
      subtotal: Number(order.subtotal || 0),
      shipping: Number(order.shippingAmount || 0),
      tax: Number(order.taxAmount || 0),
      couponCode: asText(order.coupon?.code),
      discount: Number(order.coupon?.discountAmount || 0),
      total: Number(order.totalAmount || 0),
      recipient: asText(address.fullName),
      deliveryPhone: asText(address.phone),
      deliveryAddress: getAddress(address),
      returnStatus: formatStatus(order.returnRequest?.status),
      returnReason: asText(order.returnRequest?.reason),
      cancellationReason: asText(order.cancelReason),
    });

    for (const item of order.items || []) {
      itemRows.push({
        orderNumber: asText(order.orderNumber),
        productId: asText(item.product),
        productName: asText(item.name),
        sku: asText(item.sku),
        quantity: Number(item.quantity || 0),
        unitPrice: Number(item.unitPrice || 0),
        lineTotal: Number(item.lineTotal || 0),
      });
    }
  }

  const workbook = createXlsxWorkbook([
    {
      name: 'Orders',
      columns: [
        { header: 'Order number', key: 'orderNumber', width: 22 },
        { header: 'Order ID', key: 'orderId', width: 26 },
        { header: 'Order date', key: 'orderDate', width: 24 },
        { header: 'Customer name', key: 'customerName', width: 24 },
        { header: 'Customer email', key: 'customerEmail', width: 32 },
        { header: 'Customer phone', key: 'customerPhone', width: 18 },
        { header: 'Order status', key: 'orderStatus', width: 20 },
        { header: 'Payment method', key: 'paymentMethod', width: 18 },
        { header: 'Payment status', key: 'paymentStatus', width: 18 },
        { header: 'Items', key: 'itemSummary', width: 48 },
        { header: 'Subtotal (INR)', key: 'subtotal', type: 'currency', width: 18 },
        { header: 'Shipping (INR)', key: 'shipping', type: 'currency', width: 18 },
        { header: 'Tax (INR)', key: 'tax', type: 'currency', width: 16 },
        { header: 'Coupon', key: 'couponCode', width: 16 },
        { header: 'Discount (INR)', key: 'discount', type: 'currency', width: 18 },
        { header: 'Payable total (INR)', key: 'total', type: 'currency', width: 20 },
        { header: 'Delivery recipient', key: 'recipient', width: 24 },
        { header: 'Delivery phone', key: 'deliveryPhone', width: 18 },
        { header: 'Delivery address', key: 'deliveryAddress', width: 48 },
        { header: 'Return status', key: 'returnStatus', width: 18 },
        { header: 'Return reason', key: 'returnReason', width: 36 },
        { header: 'Cancellation reason', key: 'cancellationReason', width: 36 },
      ],
      rows: orderRows,
    },
    {
      name: 'Items',
      columns: [
        { header: 'Order number', key: 'orderNumber', width: 22 },
        { header: 'Product ID', key: 'productId', width: 26 },
        { header: 'Product name', key: 'productName', width: 40 },
        { header: 'SKU', key: 'sku', width: 20 },
        { header: 'Quantity', key: 'quantity', width: 14 },
        { header: 'Unit price (INR)', key: 'unitPrice', type: 'currency', width: 20 },
        { header: 'Line total (INR)', key: 'lineTotal', type: 'currency', width: 20 },
      ],
      rows: itemRows,
    },
  ]);

  setDownloadHeaders(
    res,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    `securelens-orders-${date}.xlsx`,
  );
  res.send(workbook);
});
