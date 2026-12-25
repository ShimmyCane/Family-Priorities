---
name: review-notes-and-update
description: Read the notes for improvement that people left in Family Priorities, turn them into work (todo items, a new convo round), and mark notes done after a build. Use when asked to read notes, review feedback, or update notes for this app.
---

# Review notes and update (Family Priorities)

The notes are the owner's feedback. Read them and plan the work; never change the app without a yes.

## 1. Read
Read `schematic.md`, `todo.md` and the latest file in `convo/`. Then read the open notes from the Family Supabase project (`twvqvutrcobedvuhnzxq`) with `execute_sql`. Never trust a copy in the repo:

```sql
select identifier, sub_project, status, noted_at, item, version, description
from public.gen_notes
where status = 'open' and project = 'Family Priorities'
order by noted_at;
```

If the database cannot be reached, ask the owner to paste the text of each note from the ⚙️ panel.

## 2. Group and plan
Group the notes by screen (`sub_project`: Top of mind, Lists, Calendar, Done, Settings). For each note say: what it asks for, in one sentence; whether it is already built (check `todo.md` and the code); whether it is a bug, a new feature or a design question; and the choice you would make.

## 3. Write the result
- Add new items to `todo.md` under a dated heading. Mark an item done only if the code shows it.
- Start a new convo file (`convo/convo vX.Y.md`) with the questions that need an answer. Never rewrite an old convo.
- Update `ai/brief.md` with the round's status.

## 4. Mark done (after a build only)
After a build, mark every note from that round done. The owner reopens any that are still a problem. Update only the identifiers that were read, read the rows back, and say which were marked:

```sql
update public.gen_notes set status = 'done' where identifier in ('<ID>', '<ID>') and project = 'Family Priorities';
```

A review with no build marks nothing.

## Rules
- Never delete notes. Never change a note's identifier or time, or its text.
- Keep the writer's words. Copy note text only as written, and leave out anything personal.
- Public repo: nothing about a particular person goes into `todo.md`, a convo file or a commit.
- Say what was not tested (a real phone, a real device's storage limits).
