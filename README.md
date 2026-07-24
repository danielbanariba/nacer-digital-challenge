# GitHub Profile Viewer

A NestJS API that reads the public GitHub API, and a Next.js frontend that
renders the result. Built as a technical challenge for **Nacer Digital**.

| | |
|---|---|
| **Frontend** | https://nacer-digital-web.vercel.app |
| **API** | https://nacer-digital-api.vercel.app/user/danielbanariba |
| **Health** | https://nacer-digital-api.vercel.app/health |

```
apps/api   NestJS 11 · TypeScript strict · Jest — GET /user/:username
apps/web   Next.js 16 · React 19 · Tailwind 4 — Server Component UI
```

The frontend calls **our API**, never `api.github.com` directly. That is a
requirement of the brief and the correct boundary: the backend owns the
provider, its token, its rate limits, and the response shape.

---

## The API

### `GET /user/:username`

```bash
curl https://nacer-digital-api.vercel.app/user/danielbanariba
```

```json
{
  "username": "danielbanariba",
  "name": "Daniel Barrientos Anariba",
  "bio": "Software Engineer Full Stack",
  "avatarUrl": "https://avatars.githubusercontent.com/u/69573860?v=4",
  "profileUrl": "https://github.com/danielbanariba",
  "company": "Grupo Farinter",
  "location": "Honduras",
  "blog": "https://danielbanariba.dev",
  "twitterUsername": null,
  "publicRepos": 31,
  "publicGists": 1,
  "followers": 11,
  "following": 14,
  "createdAt": "2020-08-12T07:22:00Z",
  "updatedAt": "2026-07-16T20:07:41Z"
}
```

| Status | When | Body |
|---|---|---|
| `200` | Profile found | The payload above |
| `400` | Username is not a valid GitHub handle | Validation message |
| `404` | GitHub has no such user | `{ statusCode, error, message, path, timestamp }` |
| `502` | GitHub unreachable, or it returned 5xx | Same error envelope |
| `503` | GitHub rate limit exhausted | Same envelope + `Retry-After` header |

`503` rather than `429` on a rate limit is deliberate: the caller did not
exceed *our* limit — GitHub's quota ran out on our side, which makes it a
temporary outage from the client's point of view.

### `GET /health`

Liveness probe. Never touches GitHub, so a red health check means *our* API is
down, not that the upstream is having a bad day.

---

## Architecture

`apps/api` is organized by business capability, not by technical role, with
dependencies pointing inward:

```
presentation ──▶ application ──▶ domain ◀── infrastructure

src/github-profile/
├── domain/            entity · port · domain errors   (zero framework imports)
├── application/       the use case                     (depends only on the port)
├── infrastructure/    GitHub REST adapter              (implements the port)
├── presentation/      controller · DTO · error filter
└── github-profile.module.ts   the only file that binds port → adapter
```

What this buys, concretely:

- **The domain never imports `@nestjs/*`.** It is plain TypeScript.
- **Swapping GitHub for another provider is a one-line change** on the
  `useClass` in the module.
- **`GithubApiProfileRepository` is the only file that knows GitHub exists** —
  its payload shape, its status-code semantics, its rate-limit headers.
- **Domain errors, not `HttpException`, flow upward.** One exception filter
  maps them to HTTP, so changing a status code is a one-line edit.

### Deliberate details

- Route params are validated against GitHub's real username grammar. Beyond
  rejecting junk, that stops anything that could reshape the upstream URL from
  reaching the adapter — and the adapter percent-encodes on top of that.
- Every outbound request carries an `AbortSignal.timeout`. A hung upstream
  must not hold a serverless function open until the platform kills it.
- GitHub returns `""` for empty optional fields; the adapter normalizes those
  to `null` so the frontend has one emptiness check, not two.

---

## Running locally

```bash
npm install     # workspaces install both apps
npm run dev     # api on :3001, web on :3000
```

Copy the env templates if you need to change defaults:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

A `GITHUB_TOKEN` is **optional**. Without one, GitHub allows 60 requests/hour
per IP; with one, 5000. A fine-grained token with **no scopes** is enough —
this service only reads public data.

## Tests

```bash
npm test        # 16 unit tests
npm run test:e2e   # 8 end-to-end tests
```

Written test-first, and structured by layer:

- **Use case** — against a hand-written in-memory fake, not a `jest.mock`. The
  compiler checks the fake against the port, so changing the interface breaks
  the test loudly instead of silently passing.
- **Adapter** — against a stubbed `fetch`, asserting the URL, the headers, the
  mapping, and every failure translation (404, rate limit, 5xx, network error,
  timeout).
- **HTTP** — boots the real Nest app with the port swapped for a stub. No test
  touches `api.github.com`, so the suite is fast, deterministic, and immune to
  rate limiting.

---

## Deployment

Two Vercel projects from one repository:

| Project | Root Directory |
|---|---|
| API | `apps/api` |
| Web | `apps/web` |

NestJS deploys to Vercel with **zero configuration** — no `vercel.json`, no
`api/index.ts` wrapper, no `serverless-express`. Vercel detects `src/main.ts`
and turns the whole app into a single Function on Fluid compute. Most guides
online still describe the old wrapper approach; it is no longer needed.

The web project needs `API_BASE_URL` pointing at the deployed API. Set it
before building — env vars are read at build time, so an existing deployment
will not pick up a newly added variable.

---

## Design

The frontend is committed to one idea: **tenure**.

A profile card normally throws the join date away in a caption. Here the
account's lifespan gets the only accent color on the page, because duration is
the one dimension in this dataset where order carries real information. The
counters stay quiet, the metadata sits in hairline rows, and the page states
its own data source in the footer.

Type is split by role — Space Grotesk for the few display moments, JetBrains
Mono for everything else, since the subject is machine-read data. Motion is a
single orchestrated page-load reveal, and it is disabled under
`prefers-reduced-motion`.

---

## Working with AI agents

The repository carries its own agent harness, because both frameworks sit on
majors newer than most model training data.

```
.claude/skills/nestjs-hexagonal/       layering rules, DI tokens, test strategy
.claude/skills/nextjs-app-router/      Server Components, the Next 16 cache model
.claude/skills/vercel-monorepo-deploy/ zero-config NestJS, env wiring, debug order
.mcp.json                              next-devtools · context7 · GitHub
CLAUDE.md                              entry point and hard rules
```

The rule the harness exists to enforce: **do not write these frameworks from
memory.** Next.js 16 ships version-exact docs at
`apps/web/node_modules/next/dist/docs/` and warns agents outright that its APIs
have changed; `next-devtools` exposes live build and runtime errors from the
running dev server; `context7` serves current NestJS docs.

That guidance is not decorative — it caught two things during this build that
recalled knowledge would have gotten wrong: `fetch` is no longer cached by
default in Next.js 16, and NestJS on Vercel no longer needs a serverless
wrapper.
