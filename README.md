# Inkmesh: API Gateway

**The NestJS API gateway for Inkmesh, a real-time collaborative fiction-writing platform. It handles authentication, REST endpoints and WebSocket rooms, and sends work to backend microservices over TCP.**

![NestJS](https://img.shields.io/badge/NestJS_11-E0234E?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?logo=socketdotio&logoColor=white)
![Auth0](https://img.shields.io/badge/Auth0-EB5424?logo=auth0&logoColor=white)
![Jest](https://img.shields.io/badge/Jest-C21325?logo=jest&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F69220?logo=pnpm&logoColor=white)

> **Inkmesh is a full-stack project split across four repositories:**
> [client](https://github.com/FenrisuIven/client_inkmesh) · **api** (this repo) · [services](https://github.com/FenrisuIven/services_inkmesh) · [contracts](https://github.com/FenrisuIven/contracts_inkmesh)

---

## Highlights

- **API gateway pattern:** a single public entry point. Each domain module forwards requests to its microservice with `ClientProxy` over NestJS TCP transport.
- **Full OAuth 2.0 authorization-code flow with Auth0:** the gateway builds the login URL, swaps the code for tokens on the server, and sets an **HttpOnly, Secure, SameSite** cookie. It also syncs the user into the database on first login.
- **Layered security:**
  - JWT validation guard (`express-oauth2-jwt-bearer`)
  - a **role-based access guard** with a custom `@Roles()` decorator that checks project roles (Owner / Moderator / Writer) against the users service
  - an API-key guard for server-to-server user sync
- **Real-time WebSocket gateways (Socket.IO):**
  - `drafts` namespace: broadcasts collaborative edits (Quill Deltas) to everyone in a project room, then hands them to the drafts service to be saved
  - `chat-rooms` namespace: live project chat that checks project membership before joining and sends the message history on join
- **Image processing:** character images are resized and cropped into thumbnails with **sharp** before they are stored.
- **Strict input validation:** a global `ValidationPipe` with whitelisting and `class-validator` DTOs.
- **Production-ready setup:** CORS allowlist, trust-proxy setting for Cloudflare, cookie parsing, and config loaded from the environment with `@nestjs/config`.

## Architecture

```mermaid
flowchart LR
    C[Next.js client] -- "REST / Socket.IO" --> G
    subgraph G["API gateway (this repo)"]
      direction TB
      AUTH[Auth module<br/>Auth0 + guards]
      REST[REST controllers]
      WS[WebSocket gateways<br/>drafts · chat-rooms]
    end
    G -- "TCP :4002–4007" --> S["Microservices<br/>documents · projects · drafts<br/>users · characters · chat-rooms"]
    S --> DB[(PostgreSQL)]
    S --> GD[(Google Drive)]
```

## API Overview

| Module | Endpoints (examples) |
|---|---|
| **Auth** | `GET /auth/login`, `GET /auth/callback`, `GET /auth/logout`, `GET /auth/me`, `POST /auth/sync` |
| **Projects** | `POST /projects`, `GET /projects/me`, `GET/POST /projects/:id/members`, `GET/POST/DELETE /projects/:id/characters` |
| **Documents** | `POST /document`, `GET /document/project/:projectId`, `POST /document/:docId/session/init`, `POST /document/:docId/sync` |
| **Characters** | CRUD on `/characters`, visibility toggle, image gallery upload, download and delete |
| **Drafts** | `POST /projects/:projectId/draft/reset` and WebSocket events `draft:join`, `draft:update` |
| **Chat** | `GET/DELETE /projects/:projectId/chat-rooms` and WebSocket events `chat:join`, `chat:message` |

## Tech Stack

| Category | Technologies |
|---|---|
| Framework | NestJS 11 (Express platform), TypeScript |
| Communication | `@nestjs/microservices` (TCP), `@nestjs/websockets` and Socket.IO |
| Auth / Security | Auth0, `express-oauth2-jwt-bearer`, `jsonwebtoken`, custom guards and decorators, cookie-parser |
| Validation | class-validator, class-transformer |
| Media | sharp |
| Testing / Tooling | Jest, Supertest, ESLint, Prettier, pnpm |

## Getting Started

This package is part of a **pnpm workspace** with `@inkmesh/contracts`. The microservices from [services_inkmesh](https://github.com/FenrisuIven/services_inkmesh) have to be running.

```bash
pnpm install
pnpm start:dev     # http://localhost:4001
```

### Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port (default `4001`) |
| `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_AUDIENCE`, `AUTH0_CALLBACK_URL` | Auth0 application settings |
| `AUTH0_SYNC_SECRET` | API key for the server-to-server `/auth/sync` endpoint |
| `FRONTEND_URL`, `API_URL`, `COOKIE_DOMAIN` | Redirects and cookie scope |
| `*_SERVICE_HOST`, `*_SERVICE_PORT` | Addresses of the microservices (users, projects, documents, drafts, characters, chat rooms) |

### Scripts

```bash
pnpm start:dev     # watch mode
pnpm build         # compile to dist/
pnpm start:prod    # run the compiled build
pnpm test          # unit tests (Jest)
pnpm lint          # ESLint + Prettier
```

## Author

**[Alona Mostova](https://github.com/FenrisuIven)**, Full-Stack Web Developer <!-- TODO: add your name and LinkedIn / portfolio link -->
