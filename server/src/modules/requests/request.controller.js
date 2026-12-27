import { listReviewsForTransaction } from '../reviews/review.service.js';
import { toRequestDetail, toRequestSummary } from './request.dto.js';
import {
  cancelRequest,
  confirmHandover,
  confirmReturn,
  createRequest,
  decideRequest,
  getRequestById,
  initiateReturn,
  listReceivedRequests,
  listSentRequests,
} from './request.service.js';

const respond = (res, userId, request, status = 200) =>
  res.status(status).json({ success: true, data: { request: toRequestSummary(request, userId) } });

export const requestController = {
  async create(req, res) {
    respond(res, req.user._id, await createRequest(req.user._id, req.body), 201);
  },

  async sent(req, res) {
    const { requests, meta } = await listSentRequests(req.user._id, req.validatedQuery);
    res.json({ success: true, data: { requests: requests.map((request) => toRequestSummary(request, req.user._id)), ...meta } });
  },

  async received(req, res) {
    const { requests, meta } = await listReceivedRequests(req.user._id, req.validatedQuery);
    res.json({ success: true, data: { requests: requests.map((request) => toRequestSummary(request, req.user._id)), ...meta } });
  },

  async detail(req, res) {
    const request = await getRequestById(req.params.requestId, req.user._id);
    const reviews = await listReviewsForTransaction(request._id);
    res.json({ success: true, data: { request: toRequestDetail(request, req.user._id, reviews) } });
  },

  async decide(req, res) {
    respond(res, req.user._id, await decideRequest(req.params.requestId, req.user._id, req.body.decision));
  },

  async cancel(req, res) {
    respond(res, req.user._id, await cancelRequest(req.params.requestId, req.user._id));
  },

  async confirmHandover(req, res) {
    respond(res, req.user._id, await confirmHandover(req.params.requestId, req.user._id));
  },

  async initiateReturn(req, res) {
    respond(res, req.user._id, await initiateReturn(req.params.requestId, req.user._id));
  },

  async confirmReturn(req, res) {
    respond(res, req.user._id, await confirmReturn(req.params.requestId, req.user._id));
  },
};
