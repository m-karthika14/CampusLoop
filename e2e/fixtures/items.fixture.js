/** Seeds an item through the real API (same origin as the page, so the session cookie applies). */
export async function createItemViaApi(page, overrides = {}) {
  const payload = {
    title: 'Scientific Calculator',
    description: 'A reliable scientific calculator, barely used this semester.',
    category: 'Study Equipment',
    condition: 'Good',
    availabilityNote: 'Available most weekdays after 4pm.',
    ...overrides,
  };

  const response = await page.request.post('/api/v1/items', {
    headers: { 'X-Requested-With': 'campusloop' },
    data: payload,
  });
  if (!response.ok()) {
    throw new Error(`Failed to seed a test item: ${response.status()} ${await response.text()}`);
  }
  return (await response.json()).data.item;
}
