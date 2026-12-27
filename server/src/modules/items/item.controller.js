import { toItemDetail, toItemSummary } from './item.dto.js';
import {
  createItem,
  deleteItem,
  getItemById,
  listExploreItems,
  listMyItems,
  setItemStatus,
  updateItem,
} from './item.service.js';

export const itemController = {
  async create(req, res) {
    const item = await createItem(req.user._id, req.body);
    res.status(201).json({ success: true, data: { item: toItemDetail(item) } });
  },

  async explore(req, res) {
    const { items, meta } = await listExploreItems(req.validatedQuery);
    res.json({ success: true, data: { items: items.map(toItemSummary), ...meta } });
  },

  async detail(req, res) {
    const item = await getItemById(req.params.itemId, req.user);
    res.json({ success: true, data: { item: toItemDetail(item) } });
  },

  async update(req, res) {
    const item = await updateItem(req.params.itemId, req.user._id, req.body);
    res.json({ success: true, data: { item: toItemDetail(item) } });
  },

  async setStatus(req, res) {
    const item = await setItemStatus(req.params.itemId, req.user._id, req.body.status);
    res.json({ success: true, data: { item: toItemDetail(item) } });
  },

  async remove(req, res) {
    await deleteItem(req.params.itemId, req.user._id);
    res.status(204).end();
  },

  async myItems(req, res) {
    const items = await listMyItems(req.user._id);
    res.json({ success: true, data: { items: items.map(toItemDetail) } });
  },
};
