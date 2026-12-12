import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

async function startTestServer() {
  const server = createApp();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    server,
    baseUrl: `http://127.0.0.1:${port}`,
  };
}

describe('REST API', () => {
  let server;
  let baseUrl;

  beforeEach(async () => {
    ({ server, baseUrl } = await startTestServer());
  });

  afterEach(async () => {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('returns API metadata on GET /', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'running');
    assert.ok(data.endpoints.health);
  });

  it('returns health status on GET /health', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'ok');
    assert.equal(typeof data.uptime, 'number');
    assert.ok(data.timestamp);
  });

  it('supports full CRUD lifecycle on /api/items', async () => {
    // Initially empty
    const listEmpty = await fetch(`${baseUrl}/api/items`);
    assert.equal(listEmpty.status, 200);
    assert.deepEqual(await listEmpty.json(), { items: [], count: 0 });

    // Create
    const createRes = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'First Item', description: 'Initial desc' }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.ok(created.id);
    assert.equal(created.name, 'First Item');
    assert.equal(created.description, 'Initial desc');
    assert.equal(createRes.headers.get('location'), `/api/items/${created.id}`);

    // Get one
    const getRes = await fetch(`${baseUrl}/api/items/${created.id}`);
    assert.equal(getRes.status, 200);
    assert.deepEqual(await getRes.json(), created);

    // List
    const listRes = await fetch(`${baseUrl}/api/items`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.count, 1);
    assert.equal(listBody.items[0].id, created.id);

    // Partial update (PATCH)
    const patchRes = await fetch(`${baseUrl}/api/items/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Renamed Item' }),
    });
    assert.equal(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.equal(patched.name, 'Renamed Item');
    assert.equal(patched.description, 'Initial desc');

    // Full update (PUT) resets omitted optional description
    const putRes = await fetch(`${baseUrl}/api/items/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Replaced Item' }),
    });
    assert.equal(putRes.status, 200);
    const replaced = await putRes.json();
    assert.equal(replaced.name, 'Replaced Item');
    assert.equal(replaced.description, '');

    // Delete
    const deleteRes = await fetch(`${baseUrl}/api/items/${created.id}`, {
      method: 'DELETE',
    });
    assert.equal(deleteRes.status, 204);

    // Confirm deleted
    const afterDelete = await fetch(`${baseUrl}/api/items/${created.id}`);
    assert.equal(afterDelete.status, 404);
  });

  it('validates payloads and handles errors cleanly', async () => {
    const invalidJson = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-json',
    });
    assert.equal(invalidJson.status, 400);

    const missingName = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: 'missing name' }),
    });
    assert.equal(missingName.status, 400);

    const unknownRoute = await fetch(`${baseUrl}/api/unknown`);
    assert.equal(unknownRoute.status, 404);

    const methodNotAllowed = await fetch(`${baseUrl}/health`, { method: 'POST' });
    assert.equal(methodNotAllowed.status, 405);
    assert.equal(methodNotAllowed.headers.get('allow'), 'GET, OPTIONS');
  });
});
