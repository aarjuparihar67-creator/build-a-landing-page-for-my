# build-a-landing-page-for-my

Starter Node.js REST API (zero external dependencies, built with native Node.js modules).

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

Environment variables:
- `PORT` (default `3000`)
- `HOST` (default `0.0.0.0`)

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | API metadata and available endpoints |
| `GET` | `/health` | Health check (`status`, `uptime`, `timestamp`) |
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

# Create an item
curl -X POST http://localhost:3000/api/items \
  -H "Content-Type: application/json" \
  -d '{"name":"Sample Item","description":"Hello REST API"}'

# List items
curl http://localhost:3000/api/items
```
