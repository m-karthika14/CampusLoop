/** Seeds or decides a request through the real API, sharing the page's session cookie. */
export async function createRequestViaApi(page, body) {
  const response = await page.request.post('/api/v1/requests', {
    headers: { 'X-Requested-With': 'campusloop' },
    data: body,
  });
  if (!response.ok()) {
    throw new Error(`Failed to seed a test request: ${response.status()} ${await response.text()}`);
  }
  return (await response.json()).data.request;
}

export function decideRequestViaApi(page, requestId, decision) {
  return page.request.patch(`/api/v1/requests/${requestId}/decision`, {
    headers: { 'X-Requested-With': 'campusloop' },
    data: { decision },
  });
}
