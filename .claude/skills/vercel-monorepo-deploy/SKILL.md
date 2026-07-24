---
name: vercel-monorepo-deploy
description: Deploy or troubleshoot this npm-workspaces monorepo on Vercel as two projects (NestJS API + Next.js web). Use when deploying, wiring env vars across the two projects, editing main.ts for serverless, or debugging a failed/404 Vercel deployment.
---

# Vercel Monorepo Deploy Playbook

Two Vercel projects, one Git repository:

| Vercel project | Root Directory | Framework detected |
|---|---|---|
| `nacer-digital-api` | `apps/api` | NestJS |
| `nacer-digital-web` | `apps/web` | Next.js |

## NestJS on Vercel is zero-config

Verified against https://vercel.com/docs/frameworks/backend/nestjs (updated
2026-07-06). Most blog posts you will find are **outdated** — ignore them.

**Do NOT** add any of these; they are cargo cult from the pre-2025 era:

- a `vercel.json` with `builds`/`routes` pointing at `dist/main.js`
- an `api/index.ts` wrapper exporting a serverless handler
- `serverless-express` / `@vendia/serverless-express`
- conditional `export default app` vs `app.listen()` branching on `VERCEL`

What Vercel actually needs: an entrypoint at one of
`src/main.*`, `src/app.*`, `src/index.*`, `src/server.*`, or the same names at
the package root — that calls `app.listen()`. The whole Nest app becomes a
single Vercel Function on Fluid compute.

```ts
// src/main.ts — this is enough
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

Requires **Vercel CLI ≥ 48.4.0**. Check with `vercel --version` before blaming
the code for a failed detection.

## Deploy commands

Link and deploy each app from its own directory:

```bash
cd apps/api && vercel link --yes && vercel --prod
cd apps/web && vercel link --yes && vercel --prod
```

`vercel dev` runs either app locally with the production runtime semantics.

## Env var wiring (the usual failure)

The web project needs the API's production URL. Order matters:

1. Deploy the API first, capture its production URL.
2. Set it on the **web** project: `vercel env add API_BASE_URL production`.
3. Redeploy web — env vars are read at build time, so an existing deployment
   will not pick up a newly added variable.

Use `vercel env pull .env.local` to mirror production values locally.

## CORS

If the browser calls the API directly, enable CORS on the Nest app with an
explicit origin allowlist from config — never `origin: '*'` alongside
credentials.

If the frontend fetches from a Server Component (the pattern this repo uses),
the request is server-to-server and CORS never applies. Do not debug CORS for
a request the browser is not making.

## Debug order for a broken deployment

1. `vercel inspect <url> --logs` — read the actual build/runtime error.
2. Confirm the project's **Root Directory** setting matches the app folder.
3. Confirm the entrypoint filename matches the detection list above.
4. Confirm env vars exist in the *right environment* (`production` ≠ `preview`).
5. Only then read the code.

Do not redeploy repeatedly hoping it resolves. Read the logs first.
