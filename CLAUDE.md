# nacer-digital

GitHub profile viewer. NestJS API + Next.js frontend, npm workspaces monorepo,
deployed as two Vercel projects.

```
apps/api   NestJS 11  — GET /user/:username, hexagonal architecture
apps/web   Next.js 16 — App Router, Server Components, Tailwind 4
```

## Skills — read before touching code

| Working on | Read |
|---|---|
| Anything in `apps/api` | `.claude/skills/nestjs-hexagonal/SKILL.md` |
| Anything in `apps/web` | `.claude/skills/nextjs-app-router/SKILL.md` |
| Deploying, env vars, `main.ts` | `.claude/skills/vercel-monorepo-deploy/SKILL.md` |

## Version reality check

Both frameworks are on majors newer than most training data. **Do not write
code from memory.**

- **Next.js 16**: version-exact docs are on disk at
  `apps/web/node_modules/next/dist/docs/`. Read them first. Biggest trap:
  `fetch` is no longer cached by default.
- **NestJS 11**: query the `context7` MCP (`nestjs/nest`).
- **Live app state**: the `next-devtools` MCP exposes `get_errors` and
  `get_routes` against the running dev server. Read the real error.

## Commands

```bash
npm install          # once, at the root — workspaces install both apps
npm run dev          # both apps: api on :3001, web on :3000
npm run dev:api      # api only
npm run dev:web      # web only
npm test             # api unit tests
npm run test:e2e     # api e2e tests
npm run build        # build both apps
```

## Hard rules

1. **The frontend calls our API, never api.github.com directly.** That is an
   explicit requirement of the brief and the correct architectural boundary.
2. **Tests first.** Write the failing test, then the implementation.
3. **Domain layer stays framework-free.** No `@nestjs/*` imports under
   `apps/api/src/**/domain/`.
4. **No secrets in the repo.** `.env` files are gitignored; production values
   live in Vercel env vars.
