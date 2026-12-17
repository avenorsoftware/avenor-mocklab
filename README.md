# Avenor MockLab

A local-first OpenAPI mock server and failure-scenario lab. Load an OpenAPI YAML/JSON document, configure response codes and latency, then test the generated endpoints without touching production.

## Features

- OpenAPI 3 YAML/JSON parsing
- Dynamic mock routes with path-parameter matching
- Response examples and schema-based sample generation
- Per-operation status code and latency controls
- Live response inspector and request log
- Self-hosted, zero telemetry, no API keys

## Quick start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The mock server runs on `http://localhost:8787`.

## Example

With the included store specification loaded:

```bash
curl http://localhost:8787/mock/products
curl http://localhost:8787/mock/products/101
curl -X POST http://localhost:8787/mock/orders
```

## Scripts

- `npm run dev` — run the UI and mock server
- `npm run build` — type-check and build the frontend
- `npm test` — run the mock-engine tests
- `npm run server` — run the server only

## Roadmap

- Persist named scenarios
- Import specs from a URL
- Webhook notifications
- Docker image and one-command deployment
- Shareable scenario collections

Built by [Avenor Software](https://avenorsoftware.com.tr).
