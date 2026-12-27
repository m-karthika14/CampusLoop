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

/** Handover and return steps through the real API, sharing the page's session cookie. */
export function stepViaApi(page, requestId, step) {
  return page.request.post(`/api/v1/requests/${requestId}/${step}`, { headers: { 'X-Requested-With': 'campusloop' } });
}

export async function completeLoanViaApi(lenderPage, borrowerPage, requestId) {
  await stepViaApi(lenderPage, requestId, 'handover-confirmations');
  await stepViaApi(borrowerPage, requestId, 'handover-confirmations');
  await stepViaApi(borrowerPage, requestId, 'return-initiation');
  await stepViaApi(lenderPage, requestId, 'return-confirmations');
}
