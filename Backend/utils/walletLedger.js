import Wallet from '../models/Wallet.js';
import WalletTransaction from '../models/WalletTransaction.js';
import ApiError from './ApiError.js';

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export default async function applyWalletTransaction({
  userId,
  type,
  source,
  amount,
  reason = '',
  orderId = null,
  actorId = null,
  idempotencyKey,
  session,
}) {
  if (!session) throw new Error('Wallet changes must run inside a MongoDB transaction.');
  const normalizedAmount = roundMoney(amount);
  if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0)
    throw new ApiError(422, 'Wallet amount must be greater than zero');
  if (!['credit', 'debit'].includes(type)) throw new ApiError(422, 'Invalid wallet transaction');

  const prior = await WalletTransaction.findOne({ idempotencyKey }).session(session);
  if (prior) {
    const matches =
      String(prior.user) === String(userId) &&
      prior.type === type &&
      prior.source === source &&
      prior.amount === normalizedAmount &&
      String(prior.order || '') === String(orderId || '');
    if (!matches) throw new ApiError(409, 'Wallet transaction key was already used');
    const wallet = await Wallet.findOne({ user: userId }).session(session);
    return { wallet, transaction: prior, duplicate: true };
  }

  let wallet = await Wallet.findOne({ user: userId }).session(session);
  if (!wallet) [wallet] = await Wallet.create([{ user: userId, balance: 0 }], { session });
  const balanceBefore = roundMoney(wallet.balance);
  const balanceAfter = roundMoney(
    balanceBefore + (type === 'credit' ? normalizedAmount : -normalizedAmount),
  );
  if (balanceAfter < 0) throw new ApiError(409, 'Wallet balance is not enough for this payment');
  if (balanceAfter > 99999999.99)
    throw new ApiError(422, 'Wallet balance exceeds the allowed limit');

  const updated = await Wallet.findOneAndUpdate(
    { _id: wallet._id, balance: balanceBefore },
    { $set: { balance: balanceAfter } },
    { new: true, session },
  );
  if (!updated) throw new ApiError(409, 'Wallet changed. Refresh it and try again.');

  const [transaction] = await WalletTransaction.create(
    [
      {
        user: userId,
        type,
        source,
        amount: normalizedAmount,
        balanceAfter,
        reason: String(reason || '')
          .trim()
          .slice(0, 300),
        order: orderId,
        actor: actorId,
        idempotencyKey,
      },
    ],
    { session },
  );
  return { wallet: updated, transaction, duplicate: false };
}
