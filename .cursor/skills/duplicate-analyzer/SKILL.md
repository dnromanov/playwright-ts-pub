---
name: duplicate-analyzer
description: >-
  Duplicate Analyzer: finds duplicate checks in a NormalizedTestScenarioBundle
  JSON (normalize-testtrack-scenario), proposes removals in a .deduped.md report
  with checkboxes under reports/{ddMMyyyy}/, and only after user approval writes
  matching .deduped.json (same stem; .deduped postfix on both MD and JSON; CSV
  emit DISABLED but rules retained) then rewrites live cases via TestCaseApi.
  Three analysis phases: intra-scenario, intra-bundle, then vs Automated cases
  in the same scopeId (MCP list + detail). Use when the user asks for Duplicate
  Analyzer, duplicate checks, or to dedupe normalized scenarios before write-back.
disable-model-invocation: true
---

# Duplicate Analyzer

## Goal

Find **already-covered** checks in a normalize-testtrack-scenario JSON and prepare
them for removal so scenarios stay lean. Do **not** change live TestTrack cases
until the user **approves** the analysis report.

Input: one `NormalizedTestScenarioBundle` JSON (one or many scenarios). Ids
(`projectId`, `scopeId`, `testCaseId`) come **only** from each `source` — do not
resolve them by name. Missing ids → fail that scenario / ask to re-normalize.

## Modes

| Mode | When | Allowed |
|------|------|---------|
| **Analyze** | Default when given a JSON path | Phases 1–3 + MD report. No API PUT. |
| **Apply** | User explicitly approves the report | Emit `{stem}.deduped.json` under `reports/<ddMMyyyy>/` (same stem as the analysis `.deduped.md`; folder from source date), backup, `TestCaseApi` rewrite |

Never PUT during Analyze. Never skip the report.

## Required input

Path to a **normalize-testtrack-scenario** bundle JSON (schema from that skill).

### Source location

| | |
|--|--|
| **Producer** | `normalize-testtrack-scenario` |
| **Root** | `.cursor/skills/normalize-testtrack-scenario/reports/` |
| **Layout** | `reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.json` |
| **Postfix** | none on the JSON (plain `.json`, not `.deduped` / `.inventory`) |

### Resolve when the user gives only a filename (or partial name)

Filenames begin with **`{ddMMyyyy}_`** (generation date). That prefix is the reports **date subfolder**.

1. If the argument is an absolute/relative path that exists → use it.
2. Else parse the leading `ddMMyyyy` from the basename (digits before the first `_`). Example: `09102026_153513_…-view-all-users.json` → folder `09102026` (9 Oct 2026).
3. Resolve to `.cursor/skills/normalize-testtrack-scenario/reports/<ddMMyyyy>/<basename>` (add `.json` if omitted).
4. If that path is missing, stop and ask — do **not** scan other date folders or other skills’ `reports/`.
5. Do **not** look under `duplicate-analyzer/reports`, `autotest-gap-*/reports`, repo-root `reports/`, or `.ai/` unless the user gave an explicit path there.
6. If the name has no leading `ddMMyyyy_`, ask for a full path or a correctly prefixed filename.

Apply-only options (after approval): `--dry-run`, `--no-version-bump`, `--scenario` — same as [field-mapping.md](field-mapping.md) / rewrite script.

## Duplicate unit

One unit = **action + expected** together (a step), or a **precondition** phrase.

- Prefer **semantic** sameness (same intent / same check), not only identical strings.
- When both sides have `template` + `slots`, treat matching template+slots as a **strong** duplicate signal; still confirm intent (especially persona / entity instance).
- Normalize whitespace when comparing strings; do not require character-identical prose.

### Not a duplicate (do not remove)

Same action wording for a **different instance** — e.g. another login persona (`Log in as User` vs `Log in as Admin`), another seeded user/project/entity, another row scope. Same check **for a different subject** stays.

### Merge rule (action required for a later step)

If action+expected are duplicated elsewhere, but the **action** is still required so a **later** step can run:

1. Keep the action in the dependent place (or merge into one step with the next action: `Action A. Action B` with period+space).
2. **Omit** the duplicated expected on the kept dependency step when that expected is already asserted elsewhere.
3. Record a **dependency note** on the removal (and in the report).
4. **Merge suggestion in the report (required when merge applies):** write the **full** resulting `action.raw` string after merge — the complete joined phrase(s), copied from the scenario’s real action text (including concrete values such as `'Joh'`, emails, prefixes). Do **not** use shorthand like “Fold into the following set-search step” or “omit container-displayed expected” alone. Put the omit-expected / keep-other-expecteds guidance in **Dependency note** or a short clause after the full phrase, not instead of it.

**Good:** `Click the 'Search' icon on 'User name' column header on the 'Users' table. Set a partial value, e.g. 'Joh', in the 'Search' textfield and click the 'Search' button on the 'Search container'`

**Bad:** `Fold into the following set-search step; omit container-displayed expected`

### Keep which copy

| Phase | Keeper |
|-------|--------|
| Intra-scenario | **First** occurrence in that scenario (preconditions top-to-bottom, then steps by `sourceOrder`) |
| Intra-bundle | **First scenario in the JSON file** that contains the unit; remove from later scenarios |
| Vs Automated | Keeper is the **Automated** case; mark the unit removable on the **normalized** scenario |

## Analysis phases (Analyze mode)

Copy and track:

```
- [ ] 1. Parse JSON; validate source.projectId, scopeId, testCaseId on each scenario
- [ ] 2. Phase 1 — intra-scenario (each scenario alone)
- [ ] 3. Phase 2 — intra-bundle (across scenarios in the file)
- [ ] 4. Phase 3 — vs Automated cases in source.scopeId (MCP)
- [ ] 5. Derive stem (strip .deduped/.inventory/.applied); write reports/<ddMMyyyy>/{stem}.deduped.md (folder = leading date from source stem, not today); stop and ask user to review
```

### Phase 1 — Intra-scenario

For each scenario, scan **preconditions** and **steps**:

- Find logically repeated verification units; keep the **first**; mark later ones removable.
- Apply **merge rule** + **dependency notes** when a later step needs the action.
- Instance/persona differences → not duplicates.

### Phase 2 — Intra-bundle

Across scenarios in file order:

- Find the same logical unit in more than one scenario.
- Keep it in the **earliest** scenario; mark removable in later ones (unless different instance/persona).
- Merge / dependency notes as in Phase 1.

### Phase 3 — Vs Automated (same scope)

1. Read `mcpServer`, and from any scenario `source.projectId` + `source.scopeId` (all scenarios in one bundle share them; if not, fail).
2. On that MCP server, paginate `get_scope_test_cases(projectId, scopeId)` until exhausted (fast, little interaction).
3. For each listed case, `get_test_case_by_id` and keep only those with field **Type = `Automated`** (case-insensitive). Skip Manual / other.
4. Parse Automated Summary / Preconditions / Steps (and STEP JSON description/expectedResult when present) into comparable units.
5. Semantically match remaining normalized units to Automated units. On hit → mark removable on the normalized side (Automated keeps the check).
6. Instance/persona rules still apply.

Do **not** use MCP to mutate cases. MCP is **read-only discovery** for Phase 3.

## Reports date folder (source stem — not today)

**Always** write under `reports/<ddMMyyyy>/` where `ddMMyyyy` is the **leading date from the source filename / stem** (digits before the first `_`), **not** the calendar date of the Analyze/Apply run.

Example: source `09102026_1436_…-view-all-users.json` run on 11 Oct 2026 → still `reports/09102026/…`, never `reports/11102026/` just because today is the 11th.

## Report (required before Apply)

Write:

`.cursor/skills/duplicate-analyzer/reports/<ddMMyyyy>/{stem}.deduped.md`

Create `reports/` and `reports/<ddMMyyyy>/` if missing. Do **not** write reports at the flat `reports/` root.

**Naming:**

- Take the **source** basename, drop `.json` / `.md`, strip trailing **`.deduped`** / `.inventory` / `.implement` / `.applied` (repeat). That string is the **stem** — keep it as-is (including the upstream `ddMMyyyy_HHmm` already in the name).
- Output: **`{stem}.deduped.md`** (Analyze) and **`{stem}.deduped.json`** (Apply). Only change is the skill postfix **`.deduped`** — do **not** prepend a new `ddMMyyyy_HHmm_`.
- **`ddMMyyyy` folder** = leading date from the stem (see **Reports date folder**).
- Never write a plain `{stem}.md` without `.deduped`, and never stack e.g. `.inventory.deduped`.
- Example input `09102026_1436_…-view-all-users.json` → stem `09102026_1436_…-view-all-users` →  
  `…/reports/09102026/09102026_1436_…-view-all-users.deduped.md` + same stem `.deduped.json`.

Follow [report-template.md](report-template.md). Must include:

- Source JSON path, scenario count, phase summary
- Each proposed removal: scenario title / testCaseId, phase (1|2|3), unit (action+expected or precondition), keeper location, dependency note (if any), **checkbox** (default checked)
- **Merge suggestion:** when the removal uses the merge rule, the **full** post-merge `action.raw` (see **Merge rule** item 4) — never shorthand-only; use `none` only when no merge applies
- Space for user **comments**
- Scenarios that would have **zero steps** after removals → note they will get **Status = Rejected** on apply
- Explicit: **Do not apply until the user approves**

In chat: link the report path and ask the user to review (uncheck / comment) then say **approve** (or equivalent).

### Approval rule

- User may uncheck rows or comment during review.
- **Approve** = apply **all removals that remain checked** in the report (one approval action; not a separate per-item approve command).
- If the user disagrees with the set, they adjust checkboxes or ask to re-analyze; do not PUT until approve.

## Apply mode (after approval)

Only when the user approves:

```
- [ ] 1. Read the approved report; apply checked removals + merges to an in-memory bundle
- [ ] 2. Reformat every kept scenario to **phrase presentation rules** (see below) — same as normalize-testtrack-scenario
- [ ] 3. Any scenario with zero steps left → set source.status to Rejected (keep scenario in outputs)
- [ ] 4. Write updated JSON under `reports/<ddMMyyyy>/` with the **same stem** as the analysis report (see path below); set top-level `sourceNormalizedPath` to the normalize JSON path
- [ ] 4b. *(DISABLED)* Write matching `.deduped.csv` if CSV emit is re-enabled — skip for now
- [ ] 5. Backup live cases via TestCaseApi.getTestCaseById → sourceScenarios/ (see Backup)
- [ ] 6. Rewrite each case via TestCaseApi (full rewritten case — see field-mapping.md) using the deduped JSON path
- [ ] 7. Chat: deduped JSON path, backup path, per-case update result
```

**Deduped output path (required — not under `.ai/`):**

`.cursor/skills/duplicate-analyzer/reports/<ddMMyyyy>/{stem}.deduped.json`

**Naming:** same stem as the analysis `.deduped.md` — replace `.deduped.md` with `.deduped.json`. Do **not** write bare `{stem}.deduped.json` without the date folder. Do **not** write `{stem}.md` without the `.deduped` postfix. Do **not** prepend a new date/time stamp.

### CSV output — DISABLED

If CSV emit is re-enabled later, write `{stem}.deduped.csv` beside the deduped JSON (same `.deduped` postfix family), using the same column/layout rules as [../normalize-testtrack-scenario/csv-format.md](../normalize-testtrack-scenario/csv-format.md) for the post-dedupe scenarios. **Do not emit CSV while disabled.**

Use the **same** `ddMMyyyy` folder as the approval report (source-stem date). Do **not** write under `.ai/normalized/`.

### Phrase presentation in `*.deduped.json` (required)

The emitted JSON **must** follow the same presentation rules as `normalize-testtrack-scenario` (chat / approval / JSON text). Apply on Apply even if the input JSON still uses semicolon-run lists. Details: [../normalize-testtrack-scenario/phrase-templates.md](../normalize-testtrack-scenario/phrase-templates.md) (**Data setup**), normalize `SKILL.md` (**Entity / value sublists**, **Expected formatting**).

| Field | Rule |
|-------|------|
| `preconditions[].text` | Multi-entity creates: intro line + `- ` bullet sublist (one entity per bullet), with newlines inside the string. Top-level list stays separate array items (Log in, Open page, …). |
| `steps[].expected.outcome` | Numbered checks `1. …` / `2. …` on new lines (restart at 1 per step). Group **similar** checks under one number with a `- ` bullet sublist. |
| `steps[].action.raw` | Keep atomic action phrases; after merge, joined actions use `. ` (period + space). |
| Report / chat preview of the deduped case | Same layout: **Expected:** on its own line, then numbered checks + bullets. |

Do **not** emit semicolon-packed multi-entity sentences in the deduped JSON when a bullet sublist applies.
### Backup (`sourceScenarios/`)

Same as before Apply PUT:

1. `getTestCaseById` for each scenario being written.
2. Shared `folderId` required.
3. File under `.cursor/skills/duplicate-analyzer/sourceScenarios/`:

| Selected | Filename |
|----------|----------|
| Several | `{normalizeStamp}_{folderId}.json` |
| One | `{normalizeStamp}_{folderId}_{testCaseId}.json` |

**`{normalizeStamp}`** = the leading `ddMMyyyy_HHmm` (or `ddMMyyyy_HHmmss`) from the **normalize-testtrack-scenario** JSON filename that was the Analyze/Apply input — e.g. input `…/09102026_1436_ai_normalization_project-not_normalized-view-all-users.json` → stamp `09102026_1436`. Do **not** use the backup-creation clock time or the duplicate-analyzer report / `.deduped.json` timestamp.

On Apply, set top-level `sourceNormalizedPath` on the deduped JSON to that normalize file path (so the rewrite script can derive the stamp). If a backup with that name already exists, append `_2`, `_3`, … before `.json` (still keep the normalize stamp prefix).

Body: `savedAt`, `sourceNormalizedPath` (normalize JSON path), `folderId`, `cases[]`.

Prefer script:

`npx ts-node --transpile-only .cursor/skills/duplicate-analyzer/scripts/rewrite-from-json.ts -- <dedupedJsonPath> [--source-normalize <normalizeJsonPath>]`

### API rewrite

Ids from JSON only. Methods:

1. `getTestCaseById` (backup batch)
2. `entity.projectId = source.projectId` then map full case ([field-mapping.md](field-mapping.md)) — including **Status = Rejected** when zero steps
3. `updateTestCase(entity, source.scopeId)`
4. `incrementTestCaseVersion(testCaseId, projectId)` unless `--no-version-bump`

Zero-step scenarios: still PUT with empty/absent STEP instances as produced by mapping, **Status** field `Rejected`, and a clear Summary/intent note allowed only if already in the deduped JSON (do not invent new intent unless empty).

## Do not

- PUT or version-bump during Analyze
- MCP create/edit during any mode
- Remove different-instance / different-persona checks
- Guess project/scope/case ids
- Edit `ui-map.json`

## References

- [analysis-rules.md](analysis-rules.md)
- [report-template.md](report-template.md)
- [field-mapping.md](field-mapping.md)
- [../normalize-testtrack-scenario/schema.json](../normalize-testtrack-scenario/schema.json)
- [../normalize-testtrack-scenario/phrase-templates.md](../normalize-testtrack-scenario/phrase-templates.md)
- [../normalize-testtrack-scenario/SKILL.md](../normalize-testtrack-scenario/SKILL.md) — **Entity / value sublists**, **Expected formatting**
- `api/TestCaseApi.ts`
