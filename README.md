# Avenor MockLab

[![CI](https://github.com/avenorsoftware/avenor-mocklab/actions/workflows/ci.yml/badge.svg)](https://github.com/avenorsoftware/avenor-mocklab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-2563eb.svg)](LICENSE)
[![OpenAPI](https://img.shields.io/badge/OpenAPI-3.x-6BA539.svg)](https://www.openapis.org/)

A local-first OpenAPI mock server and response-scenario workspace. Import an OpenAPI document, configure status codes and latency, then call generated endpoints without waiting for a backend or touching production.

![Avenor MockLab workspace](docs/images/mocklab-overview.png)

<details>
<summary>See the scenario workflow</summary>

![Avenor MockLab demo](docs/images/mocklab-demo.gif)

</details>

## Why MockLab?

- **Start from your contract.** Paste YAML/JSON or import an OpenAPI document from a URL.
- **Test unhappy paths.** Switch between success, validation, rate-limit, and server-error responses.
- **Reproduce timing issues.** Add up to three seconds of artificial latency per operation.
- **Stay local.** No account, API key, analytics, or hosted database.
- **Keep feedback visible.** Inspect generated responses and recent requests in one workspace.

## Quick start

Requirements: Node.js 20+ and pnpm.

```bash
git clone https://github.com/avenorsoftware/avenor-mocklab.git
cd avenor-mocklab
pnpm install
pnpm dev
```

Open `http://localhost:5173`. The mock API runs at `http://localhost:8787/mock`.

## Try the included API

The sample store specification is loaded automatically:

```bash
curl http://localhost:8787/mock/products
curl http://localhost:8787/mock/products/101
curl -X POST http://localhost:8787/mock/orders
```

Select an operation in the interface to change its status code or latency before sending the request again.

## Import an OpenAPI document

Paste a YAML/JSON document into the editor or enter a direct HTTP/HTTPS URL above it. Remote documents are limited to 2 MB and requests time out after 10 seconds. Private and local network targets are blocked by default; set `ALLOW_PRIVATE_NETWORK=true` only when you intentionally need to import from a trusted local service.

## Docker

```bash
docker compose up --build
```

Open `http://localhost:8787`. The production container serves both the interface and mock endpoints from the same port.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Run the interface and mock server with live reload |
| `pnpm test` | Run parsing and remote-import tests |
| `pnpm build` | Type-check and build the production interface |
| `pnpm server` | Run the Express server |

## Project status

MockLab is an early public MVP. Current priorities include named scenario persistence, schema validation, shareable collections, and a published Docker image. Feature requests and focused pull requests are welcome.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before contributing. Report vulnerabilities privately according to [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Avenor Software

Built by [Avenor Software](https://avenorsoftware.com.tr).
