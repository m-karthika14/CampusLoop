import mongoose from 'mongoose';

import { Item } from '../../models/Item.model.js';
import { itemHasBlockingBooking } from '../requests/availability.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { paginationMeta } from '../../utils/pagination.js';
import { buildExploreQuery } from './item.query.js';

const OWNER_PUBLIC_FIELDS = 'name';

function notFound() {
  return new ApiError(404, 'Item not found', { code: 'NOT_FOUND' });
}

async function findVisibleItem(itemId, { ownerOnly = false } = {}) {
  if (!mongoose.isValidObjectId(itemId)) throw notFound();

  const item = await Item.findOne({ _id: itemId, deletedAt: null }).populate('owner', OWNER_PUBLIC_FIELDS);
  if (!item) throw notFound();
  if (ownerOnly) return item;
  return item;
}

export async function createItem(ownerId, data) {
  const item = await Item.create({ ...data, owner: ownerId });
  return item.populate('owner', OWNER_PUBLIC_FIELDS);
}

export async function listExploreItems(query) {
  const { page, limit, ...filters } = query;
  const { filter, sort, projection } = buildExploreQuery(filters);

  const [items, total] = await Promise.all([
    Item.find(filter, projection)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', OWNER_PUBLIC_FIELDS),
    Item.countDocuments(filter),
  ]);

  return { items, meta: paginationMeta({ page, limit, total }) };
}

export async function getItemById(itemId, requester) {
  const item = await findVisibleItem(itemId);
  const isOwner = String(item.owner._id) === String(requester._id);

  // Inactive listings are unlisted, not public: visible only to their owner.
  if (!isOwner && item.status !== 'active') throw notFound();
  return item;
}

async function getOwnedItem(itemId, ownerId) {
  const item = await findVisibleItem(itemId);
  if (String(item.owner._id) !== String(ownerId)) {
    throw new ApiError(403, 'You can only manage your own listings', { code: 'FORBIDDEN' });
  }
  return item;
}

export async function updateItem(itemId, ownerId, data) {
  const item = await getOwnedItem(itemId, ownerId);
  item.set(data);
  await item.save();
  return item;
}

async function assertNoBlockingBooking(itemId, action) {
  if (await itemHasBlockingBooking(itemId)) {
    throw new ApiError(409, `This item has an active booking and cannot be ${action}`, { code: 'BOOKING_CONFLICT' });
  }
}

export async function setItemStatus(itemId, ownerId, status) {
  const item = await getOwnedItem(itemId, ownerId);
  if (status === 'inactive') await assertNoBlockingBooking(item._id, 'deactivated');
  item.status = status;
  await item.save();
  return item;
}

export async function deleteItem(itemId, ownerId) {
  const item = await getOwnedItem(itemId, ownerId);
  await assertNoBlockingBooking(item._id, 'deleted');
  item.deletedAt = new Date();
  await item.save();
}

export async function listMyItems(ownerId) {
  return Item.find({ owner: ownerId, deletedAt: null }).sort({ createdAt: -1 }).populate('owner', OWNER_PUBLIC_FIELDS);
}
