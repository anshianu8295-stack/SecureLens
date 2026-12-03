import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Order from '../models/Order.js';
import adjustInventory from '../utils/adjustInventory.js';
import withTransaction from '../utils/withTransaction.js';

await connectDB();
let migrated = 0;
try {
  const cursor = Order.collection.find({ inventoryState: { $exists: false } });
  for await (const rawOrder of cursor) {
    await withTransaction(async (session) => {
      const order = await Order.findOne({
        _id: rawOrder._id,
        inventoryState: { $exists: false },
      }).session(session);
      if (!order) return;
      if (order.orderStatus === 'cancelled') {
        order.inventoryState = 'released';
      } else if (
        order.paymentMethod === 'razorpay' &&
        ['pending', 'failed'].includes(order.paymentStatus) &&
        order.orderStatus === 'pending'
      ) {
        const quantities = new Map();
        for (const item of order.items)
          quantities.set(
            String(item.product),
            (quantities.get(String(item.product)) || 0) + item.quantity,
          );
        for (const [productId, quantity] of quantities) {
          await adjustInventory({
            productId,
            orderId: order._id,
            type: 'legacy_migration',
            stockDelta: quantity,
            reservedDelta: quantity,
            idempotencyKey: `legacy-order:${order._id}:${productId}`,
            reason: 'Moved pre-reservation pending order into on-hand/reserved stock accounting',
            session,
          });
        }
        order.inventoryState = 'reserved';
      } else {
        order.inventoryState = 'committed';
      }
      order.orderHistory.push({
        event: 'legacy_inventory_state_migrated',
        from: 'legacy',
        to: order.inventoryState,
        note: 'Inventory accounting migration',
      });
      await order.save({ session });
    });
    migrated += 1;
    if (migrated % 25 === 0) console.log(`Migrated ${migrated} legacy orders`);
  }
  console.log(`Inventory migration complete. Updated ${migrated} legacy order(s).`);
} catch (error) {
  console.error('Inventory migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
