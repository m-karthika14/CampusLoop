import { toRequestSummary } from './request.dto.js';
import {
  cancelRequest,
  createRequest,
  decideRequest,
  getRequestById,
  listReceivedRequests,
  listSentRequests,
} from './request.service.js';

export const requestController = {
  async create(req, res) {
    const request = await createRequest(req.user._id, req.body);
    res.status(201).json({ success: true, data: { request: toRequestSummary(request) } });
  },

  async sent(req, res) {
    const { requests, meta } = await listSentRequests(req.user._id, req.validatedQuery);
    res.json({ success: true, data: { requests: requests.map(toRequestSummary), ...meta } });
  },

  async received(req, res) {
    const { requests, meta } = await listReceivedRequests(req.user._id, req.validatedQuery);
    res.json({ success: true, data: { requests: requests.map(toRequestSummary), ...meta } });
  },

  async detail(req, res) {
    const request = await getRequestById(req.params.requestId, req.user._id);
    res.json({ success: true, data: { request: toRequestSummary(request) } });
  },

  async decide(req, res) {
    const request = await decideRequest(req.params.requestId, req.user._id, req.body.decision);
    res.json({ success: true, data: { request: toRequestSummary(request) } });
  },

  async cancel(req, res) {
    const request = await cancelRequest(req.params.requestId, req.user._id);
    res.json({ success: true, data: { request: toRequestSummary(request) } });
  },
};
