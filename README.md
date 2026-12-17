# Do Or Due

A habit tracker built around a grid: habits down the side, days across the top.

- **Grid** — tick, count or time each habit by day, with today, the streak, the week, the month
  and your goals summed up above it. The All time view shows each habit since it began, a dot a
  day, filled on the days it was done.
- **Habits** — create and manage habits; each has its own page with today's check-in, streaks, a
  year of history and the goals it feeds.
- **Clock** — a habit measured in time (study 5 hours, read 30 minutes) has a clock to start
  when you begin and stop when you finish; the time is added to the day. Time can also be typed:
  `4h`, `3h 30m`, `90m` or `1:30`, and a day can go past its target.
- **Progress** — every habit together over a week, month, year, all time or any dates you pick:
  completion over time, an activity heatmap, a day-by-day calendar, a per-habit table and
  plain-language insights.
- **Goals** — a number to reach by a date. Goals linked to habits are worked out from check-ins;
  a goal can also be tracked by hand.

Light and dark themes, switched from the header or Settings and remembered on the device. Both
are matte: an off-white page with white cards in light mode, a dark grey page with lighter grey
cards in dark mode, with one sage accent (`src/app/globals.css`). Text is set in Figtree. Sign-up
asks for a unique username and a password; an email is optional and joins the account only once a
code sent to it is entered. Google sign-in appears when `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are set.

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

Accounts are made with a username and a password. Usernames are unique regardless of case
(`Shiv` and `shiv` clash) and are shown as typed. Sign-in takes the username or a verified email.

Better Auth needs an email on every user, so an account without one holds a placeholder at
`no-email.invalid` (`src/features/auth/placeholder-email.ts`) and the app treats it as "no email".
An address typed at sign-up or in Settings is never stored until its 6-digit code is entered, so
`user.email` only ever holds a verified address or the placeholder. That is also what makes it safe
for "Continue with Google" to sign in to an existing account whose verified email matches.

"Continue with Google" appears once `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set; register
`<BETTER_AUTH_URL>/api/auth/callback/google` as an authorized redirect URI in Google Cloud Console.
An account without a username, such as a new Google one, picks one at `/welcome` before it can
use the app.

Codes for verifying an email and resetting a password go out over SMTP (`SMTP_*` and `EMAIL_FROM`
in `.env.example`). Without them, `pnpm dev` prints each code in the terminal. In production the
send fails and is only logged: Better Auth reports success either way so that it never reveals
which addresses have accounts. An account with no email cannot reset its password.

## Where things live

| Path                                           | What it holds                                                                                                                                       |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/features/habits/rules/`                   | The rule engine: pure TypeScript, no React, Prisma or system clock. Decides what is due, what a cell shows, whether it can be changed, and streaks. |
| `src/features/habits/`                         | Habit validation, queries, server actions and the form.                                                                                             |
| `src/features/checkins/`                       | Saving a day's value, and the field for typing an exact amount.                                                                                     |
| `src/features/timers/`                         | The clock: starting, stopping and discarding it, and the controls in the header, the grid and a habit's page.                                       |
| `src/features/grid/`                           | The grid: date ranges, the client store for unsaved changes, cells and keyboard handling.                                                           |
| `src/features/stats/`                          | One habit's numbers: streaks, completion, the history calendar and the week-by-week chart.                                                          |
| `src/features/progress/`                       | All habits together: day summaries, trends, per-habit performance and insights, and the period picker. Pure functions with tests.                   |
| `src/features/goals/`                          | Goals: validation, the progress and pace engine (pure), queries, server actions and the form.                                                       |
| `src/features/auth/`, `src/features/settings/` | Accounts, sessions, time zone and week start.                                                                                                       |

A day is always the user's own calendar day, stored as a `DATE`. The user's time zone is applied
in exactly one place, `rules/clock.ts`.

## Tests

`pnpm test` runs the unit tests. `pnpm test:e2e` builds the app, serves it on port 3100 and drives
it in Chromium (run `pnpm exec playwright install chromium` once first). It signs up throwaway
`e2e-…@example.com` accounts in the database `DATABASE_URL` points at and deletes them afterwards,
so point it at a local database, not a shared one:

```bash
DATABASE_URL="postgresql://$USER@localhost:5432/do_or_due_dev?schema=public" pnpm test:e2e
```

GitHub Actions (`.github/workflows/ci.yml`) runs formatting, lint, types, unit tests and a build on
every push to `main` and every pull request, and the end-to-end tests against a fresh Postgres.

## Grid keys

Arrow keys move, Home and End jump along the row, Space or Enter ticks a cell or adds one step,
minus (or Shift+click) takes a step away, Backspace clears it, Page Up and Page Down change the
week or month. On a count or time cell, typing a number (or F2, or a right-click) opens a field
for the exact amount; for a habit with a target of an hour or more, a number on its own means
hours.

## How the numbers are worked out

- **Completion** for one habit is the share of its due days (or weeks, for an N-times-a-week
  habit) that were completed. Today does not count against it while it can still be done.
- **Across habits**, a day's score is how many of the check-ins due that day got done. A
  "perfect day" is one with everything done; the overview's streak counts those.
- **Goals** are never stored as a running total: a linked goal is recounted from check-ins every
  time, so it cannot drift from what was logged. A goal is on track while it keeps up with a
  steady pace, measured from the day it was set and from what was already done by then.
- **The clock** adds its time to the day it was started, so a session that runs past midnight
  still counts for the evening it began. The day counts as done at the minute the target was
  passed, not when the clock was stopped. A clock left running for 12 hours or more asks how long
  was really spent before adding anything. A day holds at most 24 hours.
- Archived habits keep their history but are left out of the grid, Progress and "every habit"
  goals. Archiving or pausing a habit stops its clock without adding the time.
