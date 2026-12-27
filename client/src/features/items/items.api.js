import { http } from '../../lib/http.js';

export function listItems(params) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ''),
  );
  return http(`/items?${query}`);
}

export const getItem = (itemId) => http(`/items/${itemId}`).then((data) => data.item);
export const createItem = (body) => http('/items', { method: 'POST', body }).then((data) => data.item);
export const updateItem = (itemId, body) => http(`/items/${itemId}`, { method: 'PATCH', body }).then((data) => data.item);
export const setItemStatus = (itemId, status) =>
  http(`/items/${itemId}/status`, { method: 'PATCH', body: { status } }).then((data) => data.item);
export const deleteItem = (itemId) => http(`/items/${itemId}`, { method: 'DELETE' });
export const listMyItems = () => http('/users/me/items').then((data) => data.items);
