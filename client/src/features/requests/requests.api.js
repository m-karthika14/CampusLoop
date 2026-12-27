import { http } from '../../lib/http.js';

export const getRequest = (requestId) => http(`/requests/${requestId}`).then((data) => data.request);
export const createRequest = (body) => http('/requests', { method: 'POST', body }).then((data) => data.request);
export const listSentRequests = () => http('/requests/sent').then((data) => data.requests);
export const listReceivedRequests = () => http('/requests/received').then((data) => data.requests);
export const decideRequest = (requestId, decision) =>
  http(`/requests/${requestId}/decision`, { method: 'PATCH', body: { decision } }).then((data) => data.request);
export const cancelRequest = (requestId) =>
  http(`/requests/${requestId}/cancel`, { method: 'POST' }).then((data) => data.request);

const step = (requestId, path) => http(`/requests/${requestId}/${path}`, { method: 'POST' }).then((data) => data.request);
export const confirmHandover = (requestId) => step(requestId, 'handover-confirmations');
export const initiateReturn = (requestId) => step(requestId, 'return-initiation');
export const confirmReturn = (requestId) => step(requestId, 'return-confirmations');
