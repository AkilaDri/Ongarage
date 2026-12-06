# Working from two machines

Two Claude sessions can work on this repository at the same time, one on each of the owner's machines. Both commit to `main`. These rules keep them out of each other's files.

## The notes: one per machine

`docs/handover/<machine>.md`, where `<machine>` is the output of `uname -n` (`hostname` on Windows).

- **Write only your own machine's note.** Read all the others. Because no two sessions write the same note, the notes cannot conflict.
- If your note does not exist, create it with the headings used in the other notes.

## Start of a task

1. If the working tree is clean, `git pull`. If it is not, say so and ask before pulling.
2. Read every note in this folder.
3. In your own note, under **Claimed now**, write the area and the files you expect to change, with the date and time.
4. If a file you need is claimed by another machine, stop and tell the owner. Do not edit it.
5. Remind the owner to commit and sync, so the other machine can see the claim. A claim that is not pushed protects nothing.

## While working

- A note is only as fresh as the last sync. Before editing a shared file (list below), pull again if the tree is clean, or check `git log origin/main -- <file>` after `git fetch`.
- If you need a file you did not claim, add it to your claim first.
- Keep edits to shared files small and local: add lines, do not reorder or reformat what is there.
- Changes in `packages/shared` are opt-in (a new optional prop or field), so the other machine's screens do not change under it.

## Tasks

`omarchy-main` coordinates: it writes the area plan ([user-app-plan.md](user-app-plan.md)) and the task files in [tasks/](tasks/). A task file names one machine and the files it may touch; only `omarchy-main` writes it. The machine doing the task reports in its own note, never in the task file. Pull before looking for tasks.

## Shared files (most likely to collide)

- `packages/shared/**` (used by all four apps)
- `apps/user/src/App.tsx`
- `apps/user/src/i18n/en.ts` (add a new `en-<area>.ts` file instead of adding lines to a shared one)
- `CLAUDE.md`, `apps/user/CLAUDE.md`, `docs/marketplace.md`
- `.claude/skills/ui-ux-principles/usage-log.md` (merged by keeping both sides, see `.gitattributes`; add your entry at the top, never edit another entry)

## End of a task

1. Move the claim to **Done**, with what changed and what is left open.
2. Empty **Claimed now**.
3. Tell the owner what is not committed yet.

## Git safety

- A rebase or merge you did not start belongs to the owner or the other session. Do not continue, skip or abort it.
- `git rebase --abort` and `git reset --hard` throw away uncommitted work. Never run them to get past a conflict.
- The owner decides when to commit and push code.
- **Standing permission (owner, 2026-12-06):** both machines may commit and push **handover and task files** (`docs/handover/**`) without asking each time. Nothing else is covered.
