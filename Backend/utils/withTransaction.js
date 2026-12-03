import mongoose from 'mongoose';
import ApiError from './ApiError.js';

const transactionUnavailable = (error) =>
  /Transaction numbers are only allowed|replica set|mongos|transactions are not supported/i.test(
    String(error?.message || ''),
  );

export default async function withTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(
      async () => {
        result = await work(session);
        return result;
      },
      {
        readPreference: 'primary',
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
      },
    );
    return result;
  } catch (error) {
    if (transactionUnavailable(error)) {
      throw new ApiError(
        503,
        'This action needs MongoDB transactions. Configure the local MongoDB service as a replica set (rs0) and restart it before retrying.',
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
