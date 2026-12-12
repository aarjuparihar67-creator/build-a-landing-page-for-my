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

  it('serves the AI animation landing page and static assets', async () => {
    const htmlRes = await fetch(`${baseUrl}/`, {
      headers: { Accept: 'text/html' },
    });
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get('content-type') ?? '', /text\/html/);
    const html = await htmlRes.text();
    assert.match(html, /Kinetix/);
    assert.match(html, /lang="hi"/);
    assert.match(html, /id="lang-toggle"/);
    assert.match(html, /एनीमेशन वीडियो/);

    const landingRes = await fetch(`${baseUrl}/landing`);
    assert.equal(landingRes.status, 200);
    assert.match(landingRes.headers.get('content-type') ?? '', /text\/html/);

    const cssRes = await fetch(`${baseUrl}/styles.css`);
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get('content-type') ?? '', /text\/css/);

    const jsRes = await fetch(`${baseUrl}/app.js`);
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get('content-type') ?? '', /javascript/);

    const apiMetaRes = await fetch(`${baseUrl}/api`);
    assert.equal(apiMetaRes.status, 200);
    const apiMeta = await apiMetaRes.json();
    assert.ok(apiMeta.endpoints.createAnimation);
  });

  it('supports AI animation video endpoints on /api/animations', async () => {
    const stylesRes = await fetch(`${baseUrl}/api/animations/styles`);
    assert.equal(stylesRes.status, 200);
    const stylesBody = await stylesRes.json();
    assert.ok(stylesBody.styles['neon-cyber']);
    assert.ok(stylesBody.aspectRatios.includes('16:9'));

    const listInitial = await fetch(`${baseUrl}/api/animations`);
    assert.equal(listInitial.status, 200);
    const initialBody = await listInitial.json();
    assert.equal(initialBody.count, 3);

    const createRes = await fetch(`${baseUrl}/api/animations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'अंतरिक्ष में चमकती हुई कॉस्मिक तरंगें',
        style: 'cosmic-particle',
        durationSeconds: 8,
        aspectRatio: '1:1',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.ok(created.id);
    assert.equal(created.style, 'cosmic-particle');
    assert.equal(created.durationSeconds, 8);
    assert.equal(created.aspectRatio, '1:1');
    assert.equal(created.renderConfig.mode, 'orbit-vortex');
    assert.equal(createRes.headers.get('location'), `/api/animations/${created.id}`);

    const getRes = await fetch(`${baseUrl}/api/animations/${created.id}`);
    assert.equal(getRes.status, 200);
    assert.deepEqual(await getRes.json(), created);

    const invalidStyle = await fetch(`${baseUrl}/api/animations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Test', style: 'unknown-style' }),
    });
    assert.equal(invalidStyle.status, 400);

    const invalidDuration = await fetch(`${baseUrl}/api/animations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Test', durationSeconds: 99 }),
    });
    assert.equal(invalidDuration.status, 400);

    const deleteRes = await fetch(`${baseUrl}/api/animations/${created.id}`, {
      method: 'DELETE',
    });
    assert.equal(deleteRes.status, 204);

    const missingAfterDelete = await fetch(`${baseUrl}/api/animations/${created.id}`);
    assert.equal(missingAfterDelete.status, 404);
  });

  it('serves /3d-story-shorts page and /api/story-shorts endpoints', async () => {
    const pageRes = await fetch(`${baseUrl}/3d-story-shorts`);
    assert.equal(pageRes.status, 200);
    assert.match(pageRes.headers.get('content-type') ?? '', /text\/html/);
    const pageHtml = await pageRes.text();
    assert.match(pageHtml, /shorts-canvas/);

    const jsRes = await fetch(`${baseUrl}/3d-story-shorts.js`);
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get('content-type') ?? '', /javascript/);

    const themesRes = await fetch(`${baseUrl}/api/story-shorts/themes`);
    assert.equal(themesRes.status, 200);
    const themesBody = await themesRes.json();
    assert.ok(themesBody.themes['sci-fi-3d']);

    const listInitial = await fetch(`${baseUrl}/api/story-shorts`);
    assert.equal(listInitial.status, 200);
    const initialBody = await listInitial.json();
    assert.equal(initialBody.count, 2);

    const createRes = await fetch(`${baseUrl}/api/story-shorts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'अंतरिक्ष की उड़ान',
        storyPrompt: 'एक यात्री तारों के पार जाता है। 3D पोर्टल खुलता है। नया ग्रह चमकता है।',
        theme: 'mythic-temple',
        language: 'hi',
        sceneCount: 3,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.aspectRatio, '9:16');
    assert.equal(created.sceneCount, 3);
    assert.equal(created.totalDuration, 9);
    assert.equal(created.scenes.length, 3);
    assert.equal(created.scenes[0].caption, 'एक यात्री तारों के पार जाता है');
    assert.equal(createRes.headers.get('location'), `/api/story-shorts/${created.id}`);

    const getRes = await fetch(`${baseUrl}/api/story-shorts/${created.id}`);
    assert.equal(getRes.status, 200);
    assert.deepEqual(await getRes.json(), created);

    const invalidSceneCount = await fetch(`${baseUrl}/api/story-shorts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storyPrompt: 'Test story', sceneCount: 10 }),
    });
    assert.equal(invalidSceneCount.status, 400);

    const deleteRes = await fetch(`${baseUrl}/api/story-shorts/${created.id}`, {
      method: 'DELETE',
    });
    assert.equal(deleteRes.status, 204);

    const afterDelete = await fetch(`${baseUrl}/api/story-shorts/${created.id}`);
    assert.equal(afterDelete.status, 404);
  });
});
