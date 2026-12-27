import mongoose from 'mongoose';

import { BorrowRequest } from '../../models/BorrowRequest.model.js';
import { Item } from '../../models/Item.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { parseDateOnly, todayUTC } from '../../utils/dateRange.js';
import { paginationMeta } from '../../utils/pagination.js';
import { inTransaction } from '../../utils/transaction.js';
import { notifyRequestEvent } from '../notifications/notification.service.js';
import { hasBlockingConflict } from './availability.service.js';
import { canTransition, roleOf } from './request.state-machine.js';

const DUPLICATE_KEY = 11000;
const POPULATE_PATHS = [
  { path: 'item', select: 'title imageUrl category' },
  { path: 'borrower', select: 'name' },
  { path: 'lender', select: 'name' },
];

const withParticipants = (query) => query.populate(POPULATE_PATHS);

function notFound() {
  return new ApiError(404, 'Request not found', { code: 'NOT_FOUND' });
}

function bookingConflict(message) {
  return new ApiError(409, message, { code: 'BOOKING_CONFLICT' });
}

export async function createRequest(borrowerId, { itemId, startDate: startInput, endDate: endInput, message }) {
  if (!mongoose.isValidObjectId(itemId)) throw new ApiError(404, 'Item not found', { code: 'NOT_FOUND' });

  const item = await Item.findOne({ _id: itemId, deletedAt: null });
  if (!item) throw new ApiError(404, 'Item not found', { code: 'NOT_FOUND' });
  if (String(item.owner) === String(borrowerId)) {
    throw new ApiError(403, 'You cannot request to borrow your own item', { code: 'FORBIDDEN' });
  }
  // Inactive is "unlisted", not public (matches item.service.js's getItemById): a
  // non-owner gets the same 404 as a deleted item, not a 409 that would let them tell
  // the two apart for an id they merely saw before the owner deactivated it.
  if (item.status !== 'active') throw new ApiError(404, 'Item not found', { code: 'NOT_FOUND' });

  const startDate = parseDateOnly(startInput);
  const endDate = parseDateOnly(endInput);
  if (startDate >= endDate) throw new ApiError(400, 'The end date must be after the start date', { code: 'VALIDATION_ERROR' });
  if (startDate < todayUTC()) throw new ApiError(400, 'The start date cannot be in the past', { code: 'VALIDATION_ERROR' });

  // An early, non-authoritative check for a quick response; decideRequest re-checks this
  // transactionally, which is what actually prevents a race between two approvals.
  if (await hasBlockingConflict({ item: itemId, startDate, endDate })) {
    throw bookingConflict('This item is already booked for some of the selected dates');
  }

  try {
    // The request and the lender's notification commit together or not at all.
    const request = await inTransaction(async (session) => {
      const [created] = await BorrowRequest.create(
        [{ item: itemId, borrower: borrowerId, lender: item.owner, startDate, endDate, message }],
        { session },
      );
      await notifyRequestEvent('request_received', created._id, { session });
      return created;
    });
    return withParticipants(BorrowRequest.findById(request._id));
  } catch (error) {
    if (error.code === DUPLICATE_KEY) {
      throw bookingConflict('You already have a pending request for this item and these dates');
    }
    throw error;
  }
}

async function listForParticipant(field, userId, { page, limit }) {
  const filter = { [field]: userId };
  const [requests, total] = await Promise.all([
    withParticipants(BorrowRequest.find(filter))
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    BorrowRequest.countDocuments(filter),
  ]);
  return { requests, meta: paginationMeta({ page, limit, total }) };
}

export const listSentRequests = (borrowerId, pagination) => listForParticipant('borrower', borrowerId, pagination);
export const listReceivedRequests = (lenderId, pagination) => listForParticipant('lender', lenderId, pagination);

export async function getRequestById(requestId, userId) {
  if (!mongoose.isValidObjectId(requestId)) throw notFound();

  const request = await withParticipants(BorrowRequest.findById(requestId));
  const isParticipant = request && [request.borrower._id, request.lender._id].some((id) => String(id) === String(userId));
  if (!isParticipant) throw notFound();
  return request;
}

async function loadOwnRequest(requestId, userId, participantField) {
  if (!mongoose.isValidObjectId(requestId)) throw notFound();

  const request = await BorrowRequest.findById(requestId);
  if (!request || String(request[participantField]) !== String(userId)) throw notFound();
  return request;
}

export async function decideRequest(requestId, lenderId, decision) {
  const request = await loadOwnRequest(requestId, lenderId, 'lender');
  if (request.status !== 'pending') throw bookingConflict('This request has already been decided');

  if (decision === 'rejected') {
    await inTransaction(async (session) => {
      const updated = await BorrowRequest.findOneAndUpdate(
        { _id: request._id, status: 'pending' },
        { status: 'rejected' },
        { session },
      );
      if (!updated) throw bookingConflict('This request has already been decided');
      await notifyRequestEvent('request_rejected', request._id, { session });
    });
    return withParticipants(BorrowRequest.findById(request._id));
  }

  // Approval: two concurrent approvals for overlapping requests on the same item must not
  // both succeed. Bumping bookingLockTick inside the transaction forces a write-write
  // conflict between them; MongoDB serializes the two attempts by retrying the loser, which
  // then sees the winner's now-committed approval in the conflict check below.
  const session = await mongoose.startSession();
  try {
    let updated;
    await session.withTransaction(async () => {
      const item = await Item.updateOne(
        { _id: request.item },
        { $inc: { bookingLockTick: 1 } },
        { session },
      );
      if (item.matchedCount === 0) throw bookingConflict('This item no longer exists');

      // The item may have been deactivated or deleted after the request was made (that
      // is allowed while it is only pending, since nothing is booked yet); it must not be
      // approvable once that has happened.
      const currentItem = await Item.findOne({ _id: request.item, status: 'active', deletedAt: null }).session(session);
      if (!currentItem) throw bookingConflict('This item is no longer available to borrow');

      const conflict = await hasBlockingConflict({
        item: request.item,
        startDate: request.startDate,
        endDate: request.endDate,
        excludeRequestId: request._id,
        session,
      });
      if (conflict) throw bookingConflict('Another request for overlapping dates was already approved');

      updated = await BorrowRequest.findOneAndUpdate(
        { _id: request._id, status: 'pending' },
        { status: 'approved' },
        { session },
      );
      if (!updated) throw bookingConflict('This request has already been decided');
      await notifyRequestEvent('request_approved', request._id, { session });
    });
    return withParticipants(BorrowRequest.findById(request._id));
  } finally {
    await session.endSession();
  }
}

export async function cancelRequest(requestId, borrowerId) {
  const request = await loadOwnRequest(requestId, borrowerId, 'borrower');
  if (request.status !== 'pending') throw bookingConflict('Only a pending request can be cancelled');

  await inTransaction(async (session) => {
    const updated = await BorrowRequest.findOneAndUpdate(
      { _id: request._id, status: 'pending' },
      { status: 'cancelled' },
      { session },
    );
    if (!updated) throw bookingConflict('This request has already been decided');
    await notifyRequestEvent('request_cancelled', request._id, { session });
  });
  return withParticipants(BorrowRequest.findById(request._id));
}

// ---------------------------------------------------------------------------------------
// Handover and return: two-party confirmations.
//
// Each step needs both people. The first confirmation moves the request into the matching
// "_pending" state; the second moves it on. Every action below runs in a transaction, reads
// the request fresh inside it, and is safe to repeat: a person who has already confirmed a
// step gets the current state back, not an error and not a second event.
// ---------------------------------------------------------------------------------------

/** Loads the request for a participant. Anyone else gets "not found", like every other request route. */
async function loadForStep(requestId, userId, session) {
  if (!mongoose.isValidObjectId(requestId)) throw notFound();

  const request = await BorrowRequest.findById(requestId).session(session);
  const role = request && roleOf(request, userId);
  if (!role) throw notFound();
  return { request, role };
}

function advance(request, to) {
  if (!canTransition(request.status, to)) throw bookingConflict(`A ${request.status} request cannot become ${to}`);
  request.status = to;
}

export async function confirmHandover(requestId, userId) {
  await inTransaction(async (session) => {
    const { request, role } = await loadForStep(requestId, userId, session);
    // Already confirmed by this person, at whatever stage the request has reached since.
    if (request.handoverConfirmedAt[role]) return;

    if (request.status === 'pending') throw bookingConflict('Handover can only be confirmed once the request is approved');
    if (!['approved', 'handover_pending'].includes(request.status)) {
      throw bookingConflict('This request is not waiting for a handover');
    }

    request.set(`handoverConfirmedAt.${role}`, new Date());
    const otherRole = role === 'borrower' ? 'lender' : 'borrower';
    const bothConfirmed = Boolean(request.handoverConfirmedAt[otherRole]);

    if (request.status === 'approved') advance(request, 'handover_pending');
    if (bothConfirmed) advance(request, 'borrowed');
    await request.save({ session });

    if (bothConfirmed) await notifyRequestEvent('handover_confirmed', request._id, { session });
  });
  return withParticipants(BorrowRequest.findById(requestId));
}

function notHandedOver(request) {
  return bookingConflict(
    ['approved', 'handover_pending'].includes(request.status)
      ? 'The item has not been handed over yet'
      : 'This request is not an active loan',
  );
}

/** The borrower says the item is back with the lender. */
export async function initiateReturn(requestId, borrowerId) {
  await inTransaction(async (session) => {
    const { request, role } = await loadForStep(requestId, borrowerId, session);
    if (role !== 'borrower') throw new ApiError(403, 'Only the borrower can start the return', { code: 'FORBIDDEN' });
    if (request.returnConfirmedAt.borrower) return;
    if (request.status !== 'borrowed') throw notHandedOver(request);

    request.set('returnConfirmedAt.borrower', new Date());
    advance(request, 'return_pending');
    await request.save({ session });
    await notifyRequestEvent('return_initiated', request._id, { session });
  });
  return withParticipants(BorrowRequest.findById(requestId));
}

/** The lender confirms they have the item back. This is what completes the loan. */
export async function confirmReturn(requestId, userId) {
  await inTransaction(async (session) => {
    const { request, role } = await loadForStep(requestId, userId, session);
    if (request.returnConfirmedAt[role]) return;

    if (request.status === 'borrowed') throw bookingConflict('The borrower needs to start the return first');
    if (request.status !== 'return_pending') throw notHandedOver(request);

    request.set(`returnConfirmedAt.${role}`, new Date());
    advance(request, 'completed');
    await request.save({ session });
    await notifyRequestEvent('transaction_completed', request._id, { session });
  });
  return withParticipants(BorrowRequest.findById(requestId));
}
