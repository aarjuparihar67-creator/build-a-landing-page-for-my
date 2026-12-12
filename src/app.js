import http from 'node:http';
import { ItemStore } from './store.js';

const MAX_BODY_BYTES = 1024 * 1024; // 1 MB

class HttpError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

/**
 * Write a JSON response with consistent headers.
 */
function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    ...extraHeaders,
  });
  res.end(body);
}

/**
 * Read and parse a JSON request body up to MAX_BODY_BYTES.
 */
async function readJsonBody(req) {
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      throw new HttpError(413, 'Request body too large');
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) {
    throw new HttpError(400, 'Request body is required');
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'Invalid JSON body');
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'JSON body must be an object');
  }

  return parsed;
}

/**
 * Validate item payload for create (`requireName: true`) or update (`requireName: false`).
 */
function validateItemPayload(body, { requireName }) {
  const result = {};

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim() === '') {
      throw new HttpError(400, '`name` must be a non-empty string');
    }
    result.name = body.name.trim();
  } else if (requireName) {
    throw new HttpError(400, '`name` is required');
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      throw new HttpError(400, '`description` must be a string');
    }
    result.description = body.description;
  }

  if (!requireName && result.name === undefined && result.description === undefined) {
    throw new HttpError(400, 'Provide at least one updatable field (`name` or `description`)');
  }

  return result;
}

function allowOnly(res, allowedMethods) {
  const allow = [...allowedMethods, 'OPTIONS'].join(', ');
  sendJson(res, 405, { error: 'Method Not Allowed' }, { Allow: allow });
}

/**
 * Create a Node.js HTTP server configured with the REST API routes.
 * @param {{ store?: ItemStore }} [options]
 * @returns {http.Server}
 */
export function createApp({ store = new ItemStore() } = {}) {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
      const pathname = url.pathname.replace(/\/+$/, '') || '/';
      const method = (req.method ?? 'GET').toUpperCase();

      if (method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        });
        res.end();
        return;
      }

      if (pathname === '/') {
        if (method !== 'GET') return allowOnly(res, ['GET']);
        return sendJson(res, 200, {
          name: 'rest-api',
          status: 'running',
          endpoints: {
            health: 'GET /health',
            listItems: 'GET /api/items',
            getItem: 'GET /api/items/:id',
            createItem: 'POST /api/items',
            updateItem: 'PUT|PATCH /api/items/:id',
            deleteItem: 'DELETE /api/items/:id',
          },
        });
      }

      if (pathname === '/health') {
        if (method !== 'GET') return allowOnly(res, ['GET']);
        return sendJson(res, 200, {
          status: 'ok',
          uptime: process.uptime(),
          timestamp: new Date().toISOString(),
        });
      }

      if (pathname === '/api/items') {
        if (method === 'GET') {
          const items = store.list();
          return sendJson(res, 200, { items, count: items.length });
        }
        if (method === 'POST') {
          const body = await readJsonBody(req);
          const data = validateItemPayload(body, { requireName: true });
          const created = store.create(data);
          return sendJson(res, 201, created, { Location: `/api/items/${created.id}` });
        }
        return allowOnly(res, ['GET', 'POST']);
      }

      const itemMatch = pathname.match(/^\/api\/items\/([^/]+)$/);
      if (itemMatch) {
        const id = decodeURIComponent(itemMatch[1]);

        if (method === 'GET') {
          const item = store.get(id);
          if (!item) throw new HttpError(404, 'Item not found');
          return sendJson(res, 200, item);
        }

        if (method === 'PUT' || method === 'PATCH') {
          const body = await readJsonBody(req);
          const patch = validateItemPayload(body, { requireName: method === 'PUT' });
          if (method === 'PUT' && patch.description === undefined) {
            patch.description = '';
          }
          const updated = store.update(id, patch);
          if (!updated) throw new HttpError(404, 'Item not found');
          return sendJson(res, 200, updated);
        }

        if (method === 'DELETE') {
          const deleted = store.delete(id);
          if (!deleted) throw new HttpError(404, 'Item not found');
          res.writeHead(204, {
            'Access-Control-Allow-Origin': '*',
          });
          res.end();
          return;
        }

        return allowOnly(res, ['GET', 'PUT', 'PATCH', 'DELETE']);
      }

      throw new HttpError(404, 'Route not found');
    } catch (err) {
      if (err instanceof HttpError) {
        return sendJson(res, err.status, { error: err.message }, err.headers);
      }
      return sendJson(res, 500, { error: 'Internal Server Error' });
    }
  });

  return server;
}
