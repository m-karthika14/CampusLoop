import mongoose from 'mongoose';

/**
 * Runs `work(session)` as one MongoDB transaction: everything it writes commits together or
 * not at all. `work` may run more than once if MongoDB reports a transient conflict, so it
 * must do all its reading and writing through the session it is given.
 */
export async function inTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
