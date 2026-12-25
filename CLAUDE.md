# Family Priorities (ShimmyCane/Family-Priorities)

This repo is a public, GitHub Pages app. It was graduated from the Index nursery; everything it needs is in this folder.

## Read first
1. `schematic.md`: what the app is, the data contract, the screens.
2. The latest file in `convo/`: the answers that decided the design.
3. `ai/brief.md` and `ai/lessons.md`: what was built and what was learned.
4. `todo.md`: what is open.

## Rules for this repo
- **Public repo.** No real names beyond a first name, no school or location details, no health details, no private documents, no secrets. Samples are synthetic.
- **Keys.** Browser code may hold the Supabase publishable key only (`js/config.js`). Never a service-role key or a password.
- **Database.** Tables use the `fp_` prefix and live in the Family Supabase project (`twvqvutrcobedvuhnzxq`). Each table has row-level security on, `anon` revoked, and the family login for access. Register new tables in `app_table_registry` in the same migration. Notes go to the shared `gen_notes` table, project `Family Priorities`.
- **Plain code.** HTML, CSS and vanilla JavaScript, no build step, no libraries. Build the DOM with `createElement`, never `innerHTML` on user text.
- **Versions.** Before a merge: bump `js/config.js` and every `?v=` link in `index.html` to the same value, change the `--paper` tint slightly in `css/app.css`, and add a line to `version log.md`.
- **Errors.** Show errors at the bottom of the page, behind "Show errors" in ⚙️.
- **Tickets and notes.** Use the `review-notes-and-update` and `review-tickets` skills in `.claude/skills/`. Triage first; change code only after a yes from the owner.

## Checks
- Headless check at 375 px, 768 px and 1180 px: no page errors, no horizontal scroll.
- Privacy scan before each commit: nothing personal, no secret keys.
