import InventoryAdjustment from '../models/InventoryAdjustment.js';
import Product from '../models/Product.js';
import ApiError from './ApiError.js';

export default async function adjustInventory({
  productId,
  orderId = null,
  actorId = null,
  type,
  stockDelta = 0,
  reservedDelta = 0,
  idempotencyKey,
  reason = '',
  session,
}) {
  if (!session) throw new Error('Inventory adjustments must run inside a MongoDB transaction.');
  const prior = await InventoryAdjustment.findOne({ idempotencyKey }).session(session);
  if (prior) {
    const sameRequest =
      String(prior.product) === String(productId) &&
      String(prior.order || '') === String(orderId || '') &&
      prior.type === type &&
      prior.quantityDelta === stockDelta &&
      prior.reservedDelta === reservedDelta;
    if (!sameRequest)
      throw new ApiError(409, 'This inventory request key was already used for a different change');
    return { adjustment: prior, duplicate: true };
  }

  const product = await Product.findById(productId).session(session);
  if (!product) throw new ApiError(409, 'Inventory product no longer exists');
  const stockBefore = Number(product.stock || 0);
  const reservedBefore = Number(product.reservedStock || 0);
  const stockAfter = stockBefore + stockDelta;
  const reservedAfter = reservedBefore + reservedDelta;
  if (
    stockAfter < 0 ||
    stockAfter > 999999 ||
    reservedAfter < 0 ||
    reservedAfter > 999999 ||
    reservedAfter > stockAfter
  ) {
    throw new ApiError(
      409,
      'Stock changed before this operation could complete. Refresh inventory and try again.',
    );
  }

  const version = Number(product.stockVersion || 0);
  const updated = await Product.findOneAndUpdate(
    {
      _id: product._id,
      stock: stockBefore,
      $or: [{ stockVersion: version }, { stockVersion: { $exists: false } }],
    },
    {
      $inc: { stock: stockDelta, reservedStock: reservedDelta, stockVersion: 1 },
    },
    { new: true, session },
  );
  if (!updated)
    throw new ApiError(
      409,
      'Stock changed before this operation could complete. Refresh inventory and try again.',
    );

  const [adjustment] = await InventoryAdjustment.create(
    [
      {
        idempotencyKey,
        product: product._id,
        order: orderId,
        actor: actorId,
        type,
        quantityDelta: stockDelta,
        reservedDelta,
        stockBefore,
        stockAfter,
        reservedBefore,
        reservedAfter,
        reason,
      },
    ],
    { session },
  );
  return { adjustment, duplicate: false };
}
