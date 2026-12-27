import { http } from '../../lib/http.js';

export const createRequest = (body) => http('/requests', { method: 'POST', body }).then((data) => data.request);
export const listSentRequests = () => http('/requests/sent').then((data) => data.requests);
export const listReceivedRequests = () => http('/requests/received').then((data) => data.requests);
export const decideRequest = (requestId, decision) =>
  http(`/requests/${requestId}/decision`, { method: 'PATCH', body: { decision } }).then((data) => data.request);
export const cancelRequest = (requestId) =>
  http(`/requests/${requestId}/cancel`, { method: 'POST' }).then((data) => data.request);
