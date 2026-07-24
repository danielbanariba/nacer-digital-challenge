---
name: nextjs-app-router
description: Build or modify the Next.js frontend in apps/web — App Router pages, Server Components, data fetching from the NestJS backend, loading/error UI, and caching. Use when touching anything under apps/web.
---

# Next.js App Router Playbook

Applies to `apps/web`. Next.js App Router + TypeScript + Tailwind.

## Server first, client only when forced

Every component is a Server Component by default. Add `'use client'` **only**
when the file needs one of: `useState`/`useReducer`, `useEffect`, an event
handler, a browser-only API, or a React Context provider.

Fetching data is not a reason to go client-side. Fetch on the server: no
loading waterfall, no exposed backend URL, no client bundle cost.

**Push `'use client'` to the leaves.** Marking a layout or page as a client
component drags its entire subtree into the client bundle.

## Data fetching contract for this project

The frontend must call **our NestJS endpoint**, never api.github.com directly.
That is an explicit requirement of the challenge, and it is also the correct
boundary: the backend owns provider details, tokens, and response shape.

```ts
const res = await fetch(`${env.API_BASE_URL}/user/${username}`, {
  cache: 'force-cache',
  next: { revalidate: 300 },
});
```

**Next.js 16 changed the default: `fetch` is NO LONGER cached.** Anything you
remember about automatic fetch caching is wrong here. Caching is opt-in:

- `cache: 'force-cache'` + `next: { revalidate: N }` → cached with a TTL.
- No options → uncached, and it **blocks rendering** until it resolves.

This repo runs the pre-Cache-Components model (`cacheComponents` is not enabled
in `next.config.ts`). If you ever set `cacheComponents: true`, this whole
section is void — switch to the `use cache` directive and read
`node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md` first.

Other rules that do not change:

- Read the backend URL from an env var, never a hardcoded literal.
- `fetch` does **not** throw on 4xx/5xx. Always check `res.ok` explicitly.

## Env vars

- Server-only (default): available in Server Components and Route Handlers.
- `NEXT_PUBLIC_*`: **inlined into the browser bundle at build time.** Never put
  a secret behind that prefix, and remember changing it requires a rebuild.

Prefer server-only vars. If a Server Component does the fetching, the backend
URL never needs the public prefix.

## Loading and error states

Use the file conventions instead of hand-rolling state machines:

- `loading.tsx` → streamed fallback while the segment's data resolves.
- `error.tsx` → must be a Client Component; receives `error` and `reset`.
- `not-found.tsx` → paired with `notFound()` from `next/navigation`.

A page that can fail without an `error.tsx` sibling is an incomplete page.

## Metadata

Export `metadata` (static) or `generateMetadata` (dynamic) from the page or
layout. Do not render `<title>`/`<meta>` tags by hand.

## Images

Use `next/image` for remote avatars and register the host in
`next.config.ts` under `images.remotePatterns`. An unregistered remote host
throws at runtime, not at build time — verify it by actually loading the page.

## Before writing code — mandatory

Next.js 16 ships an explicit warning in `apps/web/AGENTS.md`: *"This is NOT the
Next.js you know."* Treat remembered Next.js APIs as untrusted.

Two authoritative sources, in this order:

1. **Version-exact docs on disk**: `apps/web/node_modules/next/dist/docs/`.
   These match the installed version byte-for-byte. Start here.
2. **next-devtools MCP** (configured in `.mcp.json`): with `npm run dev:web`
   running, `get_errors` returns live build/runtime/type errors, `get_routes`
   lists real route entry points. Read the error from the running app instead
   of guessing why a page fails.

`context7` (`vercel/next.js`) is the fallback when neither of the above covers
the question.
