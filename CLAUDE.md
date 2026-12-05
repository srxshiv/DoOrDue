# Do Or Due

Habit tracker. Next.js 16 (App Router, Cache Components), React 19, TypeScript strict, Tailwind 4 + shadcn/ui (Radix), PostgreSQL via Prisma 7, Better Auth, Zod 4, Vitest, Playwright. pnpm.

@AGENTS.md

## Commands

```
pnpm dev | build | lint | typecheck | test | format
pnpm db:migrate | db:deploy | db:studio
```

## Layout

- `src/features/<domain>/` — schema (Zod), data (queries), actions (Server Functions), components. Tests sit beside the file they test.
- `src/features/habits/rules/` — the rule engine. Pure TypeScript: no React, no Prisma, no `Date.now()` inside; the current time is always passed in.
- `src/components/ui/` — shadcn primitives. `src/lib/` — cross-cutting utilities.

## Rules

- No `any`; use `unknown` and narrow. `type` over `interface` unless extending.
- Files kebab-case, components PascalCase, functions camelCase and verb-first.
- Comments only where the code cannot say why.
- Env vars only through `serverEnv()` in `src/lib/env.ts`.
- Validate every input at the boundary with Zod. Schemas are shared by forms and Server Functions.
- Every Server Function and page verifies the session itself; `proxy.ts` is only a fast first check.
- Every query is scoped by the signed-in user's id.
- Never show raw server errors to users.
- Prisma is pinned to 7.x (Better Auth does not support Prisma 8). Config file is `prisma7.config.ts`.
