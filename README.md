# Family Priorities

A shared task list for two partners. Each sees their own top five and the other's at a glance. A task is handed over by swipe and has to be accepted. Plain HTML, CSS and JavaScript, no build step, GitHub Pages.

- **Live:** https://shimmycane.github.io/Family-Priorities/
- **Works without sign-in** on one device. Signing in with the family login shares the lists through the family database.
- **Calendar tab** (0.1.7): a month view of due dates and events, with filters for whose items and what kind.
- **Notes for improvement** in the ⚙️ panel: saved on the device, and to the family database when signed in.

Graduated from `ShimmyCane/Index`, `03 Projects/Family Priorities`, on 2026-12-25. The design notes in `schematic.md` still mention a few nursery paths in `ShimmyCane/Index`; they are history, not links.

## Run it

Open `index.html` in a browser, or add `?demo=1` to the address for demo data. Nothing needs installing.

## Files

- `index.html`, `css/app.css`, `js/*.js`: the app. Script order is in `index.html`.
- `js/config.js`: the publishable key only. Never put a service-role key or a password in the repo.
- `supabase/`: the SQL for the `fp_` tables (`001_fp.sql`), a rolled-back test, and a verification query.
- `tests/`: `node tests/store.test.js` and `node tests/smoke.test.js` (needs Playwright; no network).
- `database.json`, `schematic.md`, `todo.md`, `version log.md`: the design and history.
- `convo/`: question and answer rounds. Never compacted; each round is a new version.
- `ai/`: the AI working notes (brief and lessons).
- `.claude/skills/`: `review-notes-and-update` and `review-tickets`, for reviewing notes and tickets from this repo.

## Privacy

This repo is public. Use sample names and no personal details in code, notes, convo files or tickets.
