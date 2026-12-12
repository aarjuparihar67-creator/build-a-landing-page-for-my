# build-a-landing-page-for-my

**Kinetix AI** — AI Animation Video landing page + zero-dependency Node.js REST API (built with native Node.js modules and HTML5 Canvas).

## Getting Started

Requirements: Node.js `>=20.0.0`

```bash
# Start the server (default: http://0.0.0.0:3000)
npm start

# Start with auto-reload on file changes
npm run dev

# Run tests
npm test
```

Open `http://localhost:3000/` in a browser (or `http://localhost:3000/landing`) to use the AI Animation Video studio landing page, preview 60fps procedural animations, and export `.webm` videos.

Environment variables:
- `PORT` (default `3000`)
- `HOST` (default `0.0.0.0`)

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Serves landing page for `Accept: text/html`, or API metadata JSON otherwise |
| `GET` | `/landing` | AI Animation Video landing page |
| `GET` | `/3d-story-shorts` | 3D Story Shorts vertical 9:16 studio page |
| `GET` | `/api` | API metadata and available endpoints |
| `GET` | `/health` | Health check (`status`, `uptime`, `timestamp`) |
| `GET` | `/api/story-shorts` | List 3D Story Shorts projects |
| `GET` | `/api/story-shorts/themes` | List supported 3D Story Shorts themes |
| `GET` | `/api/story-shorts/:id` | Get a single 3D Story Short with scenes |
| `POST` | `/api/story-shorts` | Create a multi-scene 3D Story Short (`storyPrompt` required) |
| `DELETE` | `/api/story-shorts/:id` | Delete a 3D Story Short |
| `GET` | `/api/animations` | List AI animation video jobs |
| `GET` | `/api/animations/styles` | List supported motion styles and aspect ratios |
| `GET` | `/api/animations/:id` | Get a single animation job by ID |
| `POST` | `/api/animations` | Create an animation job (`prompt` required; `style`, `durationSeconds`, `aspectRatio` optional) |
| `DELETE` | `/api/animations/:id` | Delete an animation job |
| `GET` | `/api/items` | List all items |
| `GET` | `/api/items/:id` | Get a single item by ID |
| `POST` | `/api/items` | Create an item (`name` required, `description` optional) |
| `PUT` | `/api/items/:id` | Replace an item (`name` required, `description` optional) |
| `PATCH` | `/api/items/:id` | Partially update an item (`name` and/or `description`) |
| `DELETE` | `/api/items/:id` | Delete an item |

## Example Usage

```bash
# Health check
curl http://localhost:3000/health

# Create an AI animation video job
curl -X POST http://localhost:3000/api/animations \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Neon cyber waves over dark ocean","style":"neon-cyber","durationSeconds":6,"aspectRatio":"16:9"}'

# List animation jobs
curl http://localhost:3000/api/animations
```
