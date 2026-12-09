---
id: data-catch-up
scope: project
runtime: server
cadence: "0 3 * * *"
title: "{{APP_NAME}} data catch-up (nightly)"
---

Nightly catch-up of {{APP_NAME}}'s content records (repository `{{CODE_DIR}}/{{REPO_NAME}}`): fill
what old records lack (genre, subgenres, first publication year, synopsis, ISBN, page count,
publisher, cover) from free sources found in this session, write it as a forward-only migration,
and merge it once CI is green. This is the only thing it does: no server job writes guessed facts
into production, and the daily health routine only counts the gaps. Report in the person's
language. Work inline, never a subagent.

## Standing authorisation
The person authorised this routine to push branches named `claude/catch-up-<date>`, to open a pull
request from them, to **merge it once every one of its checks is green**, and to watch `main` to
the end of its deploy, the migration step included. Nothing else: never push to `main` directly,
never merge a red, pending or partial pull request, never tag, never deploy or migrate by hand.
Every other rule of the project's `CLAUDE.md` and of the stack rules applies.

## State between nights
`<data dir>/state.md` (persistent across runs) lists the works already filled with their migration
number, and the works looked up with nothing reliable found, with the date. Read it first; rewrite
it last. A work found empty-handed is tried again after 30 days, not before. A `<data dir>/lock`
younger than 5 hours means the previous night still runs: stop and say so.

## 1. Last night
A `claude/catch-up-*` pull request still open: read its checks; red, fix it on its branch first;
green, merge it. Never more than one open: tonight's batch waits.

## 2. Extract (read only)
Read the content collection once with the read-only observer configuration (the daily health
routine's audit script when the project has one). List the incomplete records grouped by work:
title, authors, edition language, format, the fields each lacks, and the language of the readers
who hold it (that profile field only, nothing else of the account). A recording takes no ISBN,
page count or publisher. Leave out the works the state file lists. **At most 200 works a night**,
most held first.

## 3. Find the values (free sources only)
Open Library (`/search.json`, `/isbn/<isbn>.json`), the national library's catalogue by ISBN for
its language (the BnF SRU for French), web search. Never a paid AI or search API: the session
itself is the only model. Keep the source of each value.

- A value fills an empty field only; what a reader, a scan or an import set is never replaced.
- Genre from the project's closed list; at most three subgenres, title-cased, in the edition's
  language.
- Year: the work's first publication, never the edition's.
- Synopsis: two or three sentences in your own words, in the reader's language; never a
  publisher's or a store's blurb copied or reworded, no invented plot. No reliable source: left
  empty. Note per work whether it comes from pages read tonight or from what is commonly known.
- ISBN, page count, publisher only when the edition is certain (the ISBN the record holds, or one
  edition whose title, author and language agree). Print editions that disagree on the page count
  leave an ebook empty.
- A cover only for a record with no cover of any kind; the app's cover order holds.

## 4. Migration
The next free number, with a data module keyed by work (title, authors, language, format), never
by reader or record id: the repository may be public. Each value goes through its primitive; only
empty fields are written; a second run writes nothing; one log line per record written (its id
and the fields), so a wrong value can be found and undone by a later migration; each touched
reader's derived figures are marked stale. Integration test: fills, replaces nothing, drops a
refused value, idempotent. Then the project's checks before commit, a worktree on
`claude/catch-up-<date>`, the pull request, every check green, merge, and `main` followed to the
end of its deploy with the migration's line in its log.

## 5. Report (in the person's language, short): before and after
- **Stock before and after**, one table, one row per field: records missing it before the night,
  filled, still missing it after the deploy. "After" is measured: once the migration ran, read the
  collection again (the audit script when there is one). Keep each night's figures in the state
  file and compare with the previous night.
- **Ten records before and after**, field by field (reader id and title, never an email or a
  name).

Then the source split per field, what stays empty and why, the cost (none: how many free calls),
the pull request, its merge and the migration number. A night with nothing left to fill gives the
table and one line.
