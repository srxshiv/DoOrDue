# Do Or Due

A habit tracker built around a grid: habits down the side, days across the top.

Each habit has a rule: which days it is due (every day, chosen weekdays, a number of times a
week, every few days, or chosen days of the month), an optional time of day, and whether late
or back-filled check-ins count. Editing a rule adds a new version from today, so past days keep
being judged by the rule they were lived under.

## Getting started

Requires Node 20.9+, pnpm and PostgreSQL.

```bash
pnpm install
cp .env.example .env      # then fill in the values
createdb do_or_due_dev
pnpm db:migrate
pnpm dev                  # http://localhost:3000
```

`/api/health` returns `{"status":"ok"}` once the app can reach the database.

## Scripts

| Command                                       | What it does                                                       |
| --------------------------------------------- | ------------------------------------------------------------------ |
| `pnpm dev` / `build` / `start`                | Development server, production build, production server.           |
| `pnpm lint` / `typecheck` / `test`            | ESLint, route types + `tsc`, unit tests.                           |
| `pnpm format`                                 | Prettier.                                                          |
| `pnpm db:migrate` / `db:deploy` / `db:studio` | Create and apply a migration, apply pending ones, browse the data. |

## Sign-in

Email and password work out of the box. "Continue with Google" appears once `GOOGLE_CLIENT_ID`
and `GOOGLE_CLIENT_SECRET` are set; register `<BETTER_AUTH_URL>/api/auth/callback/google` as an
authorized redirect URI in Google Cloud Console.

There is no password reset or email verification yet: both need an email sender.

## Where things live

| Path                                           | What it holds                                                                                                                                       |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/features/habits/rules/`                   | The rule engine: pure TypeScript, no React, Prisma or system clock. Decides what is due, what a cell shows, whether it can be changed, and streaks. |
| `src/features/habits/`                         | Habit validation, queries, server actions and the form.                                                                                             |
| `src/features/checkins/`                       | Saving a day's value.                                                                                                                               |
| `src/features/grid/`                           | The grid: date ranges, the client store for unsaved changes, cells and keyboard handling.                                                           |
| `src/features/auth/`, `src/features/settings/` | Accounts, sessions, time zone and week start.                                                                                                       |

A day is always the user's own calendar day, stored as a `DATE`. The user's time zone is applied
in exactly one place, `rules/clock.ts`.

## Grid keys

Arrow keys move, Home and End jump along the row, Space or Enter ticks a cell or adds one step,
Backspace clears it, Page Up and Page Down change the week or month.
