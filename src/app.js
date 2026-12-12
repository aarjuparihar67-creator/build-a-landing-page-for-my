import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ItemStore } from './store.js';
import {
  AnimationStore,
  ANIMATION_STYLES,
  VALID_ASPECT_RATIOS,
} from './animationStore.js';
import { StoryShortStore, STORY_THEMES } from './storyShortStore.js';

const MAX_BODY_BYTES = 1024 * 1024; // 1 MB
const PUBLIC_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'public',
);

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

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
 * Validate AI animation video generation payload.
 */
function validateAnimationPayload(body) {
  if (typeof body.prompt !== 'string' || body.prompt.trim() === '') {
    throw new HttpError(400, '`prompt` must be a non-empty string');
  }
  const prompt = body.prompt.trim();
  if (prompt.length > 500) {
    throw new HttpError(400, '`prompt` must be 500 characters or fewer');
  }

  const result = { prompt };

  if (body.style !== undefined) {
    if (typeof body.style !== 'string' || !ANIMATION_STYLES[body.style]) {
      throw new HttpError(
        400,
        `\`style\` must be one of: ${Object.keys(ANIMATION_STYLES).join(', ')}`,
      );
    }
    result.style = body.style;
  }

  if (body.durationSeconds !== undefined) {
    const duration = body.durationSeconds;
    if (!Number.isInteger(duration) || duration < 2 || duration > 30) {
      throw new HttpError(400, '`durationSeconds` must be an integer between 2 and 30');
    }
    result.durationSeconds = duration;
  }

  if (body.aspectRatio !== undefined) {
    if (
      typeof body.aspectRatio !== 'string' ||
      !VALID_ASPECT_RATIOS.includes(body.aspectRatio)
    ) {
      throw new HttpError(
        400,
        `\`aspectRatio\` must be one of: ${VALID_ASPECT_RATIOS.join(', ')}`,
      );
    }
    result.aspectRatio = body.aspectRatio;
  }

  return result;
}

/**
 * Validate 3D Story Short creation payload.
 */
function validateStoryShortPayload(body) {
  if (typeof body.storyPrompt !== 'string' || body.storyPrompt.trim() === '') {
    throw new HttpError(400, '`storyPrompt` must be a non-empty string');
  }
  const storyPrompt = body.storyPrompt.trim();
  if (storyPrompt.length > 800) {
    throw new HttpError(400, '`storyPrompt` must be 800 characters or fewer');
  }

  const result = { storyPrompt };

  if (body.title !== undefined) {
    if (typeof body.title !== 'string') {
      throw new HttpError(400, '`title` must be a string');
    }
    const title = body.title.trim();
    if (title.length > 100) {
      throw new HttpError(400, '`title` must be 100 characters or fewer');
    }
    result.title = title;
  }

  if (body.theme !== undefined) {
    if (typeof body.theme !== 'string' || !STORY_THEMES[body.theme]) {
      throw new HttpError(
        400,
        `\`theme\` must be one of: ${Object.keys(STORY_THEMES).join(', ')}`,
      );
    }
    result.theme = body.theme;
  }

  if (body.language !== undefined) {
    if (body.language !== 'hi' && body.language !== 'en') {
      throw new HttpError(400, '`language` must be `hi` or `en`');
    }
    result.language = body.language;
  }

  if (body.sceneCount !== undefined) {
    if (
      !Number.isInteger(body.sceneCount) ||
      body.sceneCount < 3 ||
      body.sceneCount > 5
    ) {
      throw new HttpError(400, '`sceneCount` must be an integer between 3 and 5');
    }
    result.sceneCount = body.sceneCount;
  }

  return result;
}

/**
 * Safely serve a static file from PUBLIC_DIR.
 */
async function sendStaticFile(res, relativePath) {
  const resolved = path.resolve(PUBLIC_DIR, relativePath);
  if (!resolved.startsWith(PUBLIC_DIR + path.sep) && resolved !== PUBLIC_DIR) {
    throw new HttpError(403, 'Forbidden');
  }

  let data;
  try {
    data = await fs.readFile(resolved);
  } catch {
    throw new HttpError(404, 'Route not found');
  }

  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, {
    'Content-Type': CONTENT_TYPES[ext] ?? 'application/octet-stream',
  });
  res.end(data);
}

function getApiMetadata() {
  return {
    name: 'rest-api',
    status: 'running',
    endpoints: {
      landing: 'GET /landing',
      storyShorts: 'GET /3d-story-shorts',
      health: 'GET /health',
      listItems: 'GET /api/items',
      getItem: 'GET /api/items/:id',
      createItem: 'POST /api/items',
      updateItem: 'PUT|PATCH /api/items/:id',
      deleteItem: 'DELETE /api/items/:id',
      listAnimations: 'GET /api/animations',
      getAnimation: 'GET /api/animations/:id',
      createAnimation: 'POST /api/animations',
      deleteAnimation: 'DELETE /api/animations/:id',
      animationStyles: 'GET /api/animations/styles',
      listStoryShorts: 'GET /api/story-shorts',
      getStoryShort: 'GET /api/story-shorts/:id',
      createStoryShort: 'POST /api/story-shorts',
      deleteStoryShort: 'DELETE /api/story-shorts/:id',
      storyShortThemes: 'GET /api/story-shorts/themes',
    },
  };
}

/**
 * Create a Node.js HTTP server configured with the REST API routes and landing page.
 * @param {{ store?: ItemStore, animationStore?: AnimationStore, storyShortStore?: StoryShortStore }} [options]
 * @returns {http.Server}
 */
export function createApp({
  store = new ItemStore(),
  animationStore = new AnimationStore(),
  storyShortStore = new StoryShortStore(),
} = {}) {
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
        const accept = req.headers.accept ?? '';
        if (accept.includes('text/html')) {
          return await sendStaticFile(res, 'index.html');
        }
        return sendJson(res, 200, getApiMetadata());
      }

      if (pathname === '/api') {
        if (method !== 'GET') return allowOnly(res, ['GET']);
        return sendJson(res, 200, getApiMetadata());
      }

      if (pathname === '/landing') {
        if (method !== 'GET') return allowOnly(res, ['GET']);
        return await sendStaticFile(res, 'index.html');
      }

      if (pathname === '/3d-story-shorts') {
        if (method !== 'GET') return allowOnly(res, ['GET']);
        return await sendStaticFile(res, '3d-story-shorts.html');
      }

      if (
        pathname === '/styles.css' ||
        pathname === '/app.js' ||
        pathname === '/index.html' ||
        pathname === '/3d-story-shorts.js' ||
        pathname === '/3d-story-shorts.html'
      ) {
        if (method !== 'GET') return allowOnly(res, ['GET']);
        return await sendStaticFile(res, pathname.slice(1));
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

      if (pathname === '/api/animations/styles') {
        if (method !== 'GET') return allowOnly(res, ['GET']);
        return sendJson(res, 200, {
          styles: ANIMATION_STYLES,
          aspectRatios: VALID_ASPECT_RATIOS,
        });
      }

      if (pathname === '/api/animations') {
        if (method === 'GET') {
          const animations = animationStore.list();
          return sendJson(res, 200, { animations, count: animations.length });
        }
        if (method === 'POST') {
          const body = await readJsonBody(req);
          const data = validateAnimationPayload(body);
          const created = animationStore.create(data);
          return sendJson(res, 201, created, {
            Location: `/api/animations/${created.id}`,
          });
        }
        return allowOnly(res, ['GET', 'POST']);
      }

      const animMatch = pathname.match(/^\/api\/animations\/([^/]+)$/);
      if (animMatch) {
        const id = decodeURIComponent(animMatch[1]);

        if (method === 'GET') {
          const animation = animationStore.get(id);
          if (!animation) throw new HttpError(404, 'Animation not found');
          return sendJson(res, 200, animation);
        }

        if (method === 'DELETE') {
          const deleted = animationStore.delete(id);
          if (!deleted) throw new HttpError(404, 'Animation not found');
          res.writeHead(204, {
            'Access-Control-Allow-Origin': '*',
          });
          res.end();
          return;
        }

        return allowOnly(res, ['GET', 'DELETE']);
      }

      if (pathname === '/api/story-shorts/themes') {
        if (method !== 'GET') return allowOnly(res, ['GET']);
        return sendJson(res, 200, { themes: STORY_THEMES });
      }

      if (pathname === '/api/story-shorts') {
        if (method === 'GET') {
          const shorts = storyShortStore.list();
          return sendJson(res, 200, { shorts, count: shorts.length });
        }
        if (method === 'POST') {
          const body = await readJsonBody(req);
          const data = validateStoryShortPayload(body);
          const created = storyShortStore.create(data);
          return sendJson(res, 201, created, {
            Location: `/api/story-shorts/${created.id}`,
          });
        }
        return allowOnly(res, ['GET', 'POST']);
      }

      const shortMatch = pathname.match(/^\/api\/story-shorts\/([^/]+)$/);
      if (shortMatch) {
        const id = decodeURIComponent(shortMatch[1]);

        if (method === 'GET') {
          const short = storyShortStore.get(id);
          if (!short) throw new HttpError(404, 'Story short not found');
          return sendJson(res, 200, short);
        }

        if (method === 'DELETE') {
          const deleted = storyShortStore.delete(id);
          if (!deleted) throw new HttpError(404, 'Story short not found');
          res.writeHead(204, {
            'Access-Control-Allow-Origin': '*',
          });
          res.end();
          return;
        }

        return allowOnly(res, ['GET', 'DELETE']);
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
