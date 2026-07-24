---
name: nestjs-hexagonal
description: Build or modify NestJS features in this repo using hexagonal (ports & adapters) architecture. Use when adding an endpoint, a use case, an external-API adapter, a DTO, a guard/pipe/filter, or when writing NestJS tests under apps/api.
---

# NestJS Hexagonal Feature Playbook

Applies to `apps/api`. NestJS 11 + TypeScript strict + Jest.

## Non-negotiable layering

A feature is a folder named after the **business capability**, not the tech
(screaming architecture). Inside it, four layers with a strict dependency
direction — arrows point inward, never outward:

```
presentation ──▶ application ──▶ domain ◀── infrastructure
```

```
src/<feature>/
  domain/          # entities, value objects, ports (interfaces), domain errors.
                   # ZERO imports from @nestjs/*, axios, or any adapter.
  application/     # use cases. Depend ONLY on domain ports.
  infrastructure/  # adapters implementing domain ports (HTTP clients, DBs).
  presentation/    # controllers + DTOs. Thin: parse, delegate, map.
  <feature>.module.ts  # the only place that wires ports to adapters.
```

**Rule:** if `domain/` or `application/` imports a concrete adapter, the design
is wrong. Fix the direction, do not add a workaround.

## Wiring a port to an adapter

Ports are interfaces, so they have no runtime value. Use an injection token —
a `const` symbol/string exported next to the port.

```ts
// domain/github-profile.repository.ts
export const GITHUB_PROFILE_REPOSITORY = Symbol('GithubProfileRepository');

export interface GithubProfileRepository {
  findByUsername(username: string): Promise<GithubProfile>;
}
```

```ts
// <feature>.module.ts
@Module({
  providers: [
    GetGithubProfileUseCase,
    { provide: GITHUB_PROFILE_REPOSITORY, useClass: GithubApiProfileRepository },
  ],
})
```

```ts
// application/get-github-profile.use-case.ts
constructor(
  @Inject(GITHUB_PROFILE_REPOSITORY)
  private readonly repository: GithubProfileRepository,
) {}
```

## Errors

Throw **domain errors** from domain/application (`ProfileNotFoundError`,
`ProfileProviderUnavailableError`). Never throw `HttpException` below
presentation — that would couple the core to HTTP.

Map domain errors to HTTP status in a single `ExceptionFilter` under
`presentation/`. One mapping table, one place to change.

## Validation

Validate route/query input with `class-validator` DTOs and a global
`ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
Reject bad input at the edge; the use case receives already-valid data.

## Testing (TDD — test first, always)

| Layer | Test kind | Doubles |
|---|---|---|
| `application/` | Unit (`*.spec.ts`) | Hand-written in-memory fake implementing the port. **No `jest.mock` of adapters.** |
| `infrastructure/` | Unit against a stubbed HTTP layer | Stub `fetch`/HttpService, assert URL, headers, and mapping. |
| `presentation/` | e2e (`test/*.e2e-spec.ts`) | Boot the Nest app, override the port with the in-memory fake, hit it with `supertest`. |

An in-memory fake beats a mock: it is reusable, type-checked by the compiler,
and it fails loudly when the port changes.

Cover at minimum: happy path, not-found, upstream failure, invalid input.

## Outbound HTTP

- Always set an explicit timeout — a hanging upstream must not hang the function.
- Always send a `User-Agent`; some APIs (GitHub) reject requests without one.
- Read tokens from `ConfigService`, never `process.env` inside a use case.
- Map the upstream payload to a domain entity **inside the adapter**. The rest
  of the app must never see the provider's raw shape.

## Serverless-safe bootstrap

This API deploys to Vercel Functions. Keep `src/main.ts` free of anything that
assumes a long-lived process (no in-memory caches used as source of truth, no
`setInterval` schedulers, no local filesystem writes).

See `../vercel-monorepo-deploy/SKILL.md` before changing `main.ts`.

## Getting current docs

NestJS APIs shift between majors. Before relying on remembered API shapes, pull
live docs via the **context7 MCP**: `resolve-library-id` → `query-docs` for
`nestjs/nest`. Do not guess decorator or module option names.
