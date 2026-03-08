import { test, expect } from '@playwright/test';

/**
 * API health test — GET /api/settings/connectors
 * Verifies the endpoint returns a valid JSON object with the
 * three expected connector keys, each set to a valid status string.
 */

const VALID_STATUSES = ['ok', 'error', 'unconfigured'];

test.describe('GET /api/settings/connectors', () => {
  test('returns HTTP 200', async ({ request }) => {
    const response = await request.get('/api/settings/connectors');
    expect(response.status()).toBe(200);
  });

  test('response Content-Type is application/json', async ({ request }) => {
    const response = await request.get('/api/settings/connectors');
    expect(response.headers()['content-type']).toContain('application/json');
  });

  test('response body contains "wordpress", "gsc", and "ai" keys', async ({ request }) => {
    const response = await request.get('/api/settings/connectors');
    const body = await response.json() as Record<string, string>;
    expect(body).toHaveProperty('wordpress');
    expect(body).toHaveProperty('gsc');
    expect(body).toHaveProperty('ai');
  });

  test('each connector value is a valid status string', async ({ request }) => {
    const response = await request.get('/api/settings/connectors');
    const body = await response.json() as Record<string, string>;

    for (const key of ['wordpress', 'gsc', 'ai']) {
      expect(VALID_STATUSES).toContain(body[key]);
    }
  });

  test('response body contains no unexpected extra keys', async ({ request }) => {
    const response = await request.get('/api/settings/connectors');
    const body = await response.json() as Record<string, string>;
    const keys = Object.keys(body);
    // All keys must be one of the three known connectors
    for (const key of keys) {
      expect(['wordpress', 'gsc', 'ai']).toContain(key);
    }
  });
});
