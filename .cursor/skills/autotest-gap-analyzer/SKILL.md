---
name: autotest-gap-analyzer
description: >-
  Autotest Gap Analyzer: reads a duplicate-analyzer deduped
  NormalizedTestScenarioBundle JSON, derives required pages/modules/controls/
  API/entity/config symbols for Playwright autotests (including post-test
  cleanup API methods from OpenAPI), scans ui/ api/ config/ support/, and
  writes Ready/Partial/Missing tables under reports/{ddMMyyyy}/ plus a
  companion .inventory.json. Use when the user asks for autotest gap analysis,
  automation inventory, cleanup API gaps, or what is missing to implement
  tests from a deduped JSON.
disable-model-invocation: true
---

# Autotest Gap Analyzer

## Goal

From one **deduped** `NormalizedTestScenarioBundle` JSON, list every TypeScript
building block needed to automate the scenarios **and** to **clean up** entities
those scenarios create (delete / deactivate / archive via API), then classify
each against the repository (Ready / Partial / Missing). Write an MD report and
a companion `.inventory.json` for gap-implementer and scenario-codegen.

Do **not** generate page objects, APIs, specs, or step code. Do **not** mutate
TestTrack, `ui-map.json`, or application source.

## Required input

Path to a **duplicate-analyzer** deduped bundle JSON.

Schema: same as [../normalize-testtrack-scenario/schema.json](../normalize-testtrack-scenario/schema.json)
(optional top-level `sourceNormalizedPath` from duplicate-analyzer is allowed).

### Source location

| | |
|--|--|
| **Producer** | `duplicate-analyzer` |
| **Root** | `.cursor/skills/duplicate-analyzer/reports/` |
| **Layout** | `reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.deduped.json` |
| **Postfix** | **`.deduped`** (required) — pair MD is same stem `.deduped.md` |

### Resolve when the user gives only a filename (or partial name)

Filenames begin with **`{ddMMyyyy}_`** (generation date). That prefix is the reports **date subfolder**.

1. If the argument is an absolute/relative path that exists → use it.
2. Else parse the leading `ddMMyyyy` from the basename (digits before the first `_`). Example: `09102026_153513_…-view-all-users.deduped.json` → folder `09102026` (9 Oct 2026).
3. If the name has no skill postfix, append `.deduped.json` (or `.deduped` then `.json`).
4. Resolve to `.cursor/skills/duplicate-analyzer/reports/<ddMMyyyy>/<basename>` (must be `*.deduped.json`).
5. If that path is missing, stop and ask — do **not** scan other date folders or other skills’ `reports/`.
6. Do **not** look under `normalize-testtrack-scenario/reports`, `autotest-gap-*/reports`, repo-root `reports/`, or `.ai/` unless the user gave an explicit path there.
7. If the name has no leading `ddMMyyyy_`, ask for a full path or a correctly prefixed filename.

If the user passes a normalize JSON (not `.deduped.json`), warn once and continue
only if they confirm; prefer deduped.

Missing / empty `scenarios` → stop and ask for a valid path.

## Modes

| Mode | When | Allowed |
|------|------|---------|
| **Analyze** | Always (default) | Derive symbols, scan repo, write MD + inventory JSON |

No Apply mode. No approval gate before writing artifacts (read-only analysis).

## Checklist

Copy and track:

```
- [ ] 1. Parse JSON; validate bundle shape and non-empty scenarios
- [ ] 2. For each scenario: walk preconditions + steps (action.raw / template+slots + expected.outcome)
- [ ] 3. Tag not_automatable / intent `[not_automatable]` phrases as Out of scope (not Missing)
- [ ] 4. Derive required **runtime** symbols per [mapping-rules.md](mapping-rules.md) using
        ../normalize-testtrack-scenario/ui-map.json and phrase-templates.md
- [ ] 5. Derive **cleanup** api/apiMethod symbols for every entity the scenarios create
        (API seed or UI persist) per mapping-rules **Cleanup APIs** — consult OpenAPI
        (+ openapi-notes) like normalize Gate 3; do not assume “no delete” from memory
- [ ] 6. Deduplicate by kind+symbol; merge usedBy by testCaseId and concatenate refs
- [ ] 7. For every symbol×phrase: fill usedBy.refs (kind, index|sourceOrder, part, phrase, use);
        cleanup refs use part `"cleanup"` — see **Usage refs**
- [ ] 8. Scan repo: ui/, api/, config/, support/ (class names, methods, control fields/registry)
- [ ] 9. Classify Ready / Partial / Missing / Out of scope; note ui-map gaps separately
- [ ] 10. Build cleanupOrder (children → parents) from OpenAPI relations; emit on inventory
- [ ] 11. Derive stem = input basename without `.deduped` (also strip `.json`/`.md`); write reports/<ddMMyyyy>/{stem}.inventory.md per [report-template.md](report-template.md)
- [ ] 12. Write same-stem .inventory.json (schemaVersion **1.2.0**; never .deduped.inventory; never add a new date/time prefix) per [inventory-schema.json](inventory-schema.json)
- [ ] 13. Chat: paths + counts by status (and by kind); call out Missing/Partial **cleanup** methods
```

## Usage refs (required on every item)

Downstream codegen (gap-implementer / autotest writing) needs to know **which
scenario step** uses a symbol and **which method** to call — not only the
scenario title.

Each inventory `usedBy[]` entry:

```json
{
  "title": "T2_Search users by name with exact match",
  "testCaseId": 92521,
  "refs": [
    {
      "kind": "step",
      "sourceOrder": 3,
      "part": "action",
      "phrase": "Click the 'Search' icon on 'User name' column header on the 'Users' table",
      "use": "await usersTable.searchIcon('User name').click()"
    },
    {
      "kind": "step",
      "sourceOrder": 3,
      "part": "expected",
      "phrase": "Users with … are listed on the 'Users' table",
      "use": "await usersTable.expectRowsListed([{ name, email }])"
    }
  ]
}
```

Rules: see [mapping-rules.md](mapping-rules.md) **Usage refs** and **Cleanup APIs**.
Schema: [inventory-schema.json](inventory-schema.json) (`schemaVersion` **1.2.0**).
Never emit title-only `usedBy` without `refs`.

Cleanup symbols set `purpose: "cleanup"` and refs with `part: "cleanup"`
(e.g. `use`: `await TestScopeApi.deleteTestScope(id)` for afterAll).

## Reports date folder (source stem — not today)

**Always** write under `reports/<ddMMyyyy>/` where `ddMMyyyy` is the **leading date from the source filename / stem** (digits before the first `_`), **not** the calendar date of the Analyze run.

Example: source `09102026_153513_…-view-all-users.deduped.json` run on 11 Oct 2026 → still `reports/09102026/…`, never `reports/11102026/` just because today is the 11th.

## Output paths

`.cursor/skills/autotest-gap-analyzer/reports/<ddMMyyyy>/{stem}.inventory.md`
`.cursor/skills/autotest-gap-analyzer/reports/<ddMMyyyy>/{stem}.inventory.json`

**Naming:**

- Take the **source** basename, drop `.json` / `.md`, strip trailing **`.deduped`** / `.inventory` / `.implement` / `.applied` (repeat). That string is the **stem** — keep it as-is (including the upstream `ddMMyyyy_HHmm` / `ddMMyyyy_HHmmss` already in the name).
- Output filenames: **`{stem}.inventory.md`** and **`{stem}.inventory.json`**. Only change is the skill postfix **`.inventory`** — do **not** prepend a new `ddMMyyyy_HHmm_` (that stacked stamps, e.g. `09102026_1720_09102026_153513_…`).
- **`ddMMyyyy` folder** = leading date from the stem (see **Reports date folder**). Create `reports/` and `reports/<ddMMyyyy>/` if missing. Example stem `09102026_153513_…` → folder `09102026`.
- Never write `*.deduped.inventory.*`, `*.deduped.md`, or a plain `{stem}.md` without `.inventory`.
- Example input `09102026_153513_ai_normalization_project-not_normalized-view-all-users.deduped.json` → stem `09102026_153513_ai_normalization_project-not_normalized-view-all-users` →  
  `…/reports/09102026/09102026_153513_ai_normalization_project-not_normalized-view-all-users.inventory.md` + same stem `.inventory.json`.
- Re-run on the same source overwrites the same `{stem}.inventory.*` pair.
- Do **not** write at the flat `reports/` root. Do **not** write under `.ai/normalized/`.

## Classification

| Status | Meaning |
|--------|---------|
| **Ready** | Owning file/class exists and the method/field/control needed for the phrase is present and usable |
| **Partial** | Owning class/file exists; required method, control field, or registry entry is absent |
| **Missing** | No owning file/class found |
| **Out of scope** | Phrase is `not_automatable` or scenario intent is flagged `[not_automatable]` for that unit — do not invent symbols |

**Concrete proposals:** every Partial/Missing row must include `proposedPath` (repo-relative file) and `proposedSignature` (class / method / field sketch). Prefer ui-map `field` for controls. Prefer existing class names when the file exists → Partial, not Missing.

## Repo scan rules

Search (read-only):

- `ui/pages/**/*.ts` — `export class …Page`
- `ui/modules/**/*.ts` — modules / dialogs
- `ui/controls/**/*.ts` — control types (usually Ready infrastructure; phrase-specific controls live on modules)
- `api/**/*Api.ts`, `api/entity/**/*.ts`, `api/auth/**`
- `config/TestUsers.ts`, `config/TestConfig.ts`
- `support/**/*.ts`

Evidence: file path + symbol name (line when easy). Semantic match preferred over exact string equality for method names when intent clearly matches (e.g. `addProject` covers “project … is created” via API; `deleteTestScope` / `archiveProject` for cleanup).

For cleanup methods: scan `api/**/*Api.ts` for delete / archive / deactivate /
unassign matching OpenAPI. Class exists without the method → **Partial**. No
OpenAPI cleanup operation → **Out of scope** (not Missing) with evidence note.

Do **not** open the live app or Playwright MCP to re-document mapped UI.
Do consult OpenAPI (repo file if present, else
`https://api.example.test/v3/api-docs`) and
[../normalize-testtrack-scenario/openapi-notes.md](../normalize-testtrack-scenario/openapi-notes.md)
for cleanup operations and entity relations.

## Do not

- Generate or edit application TypeScript
- Edit `ui-map.json`
- Call TestTrack MCP mutating tools or `TestCaseApi` PUT
- Emit CSV
- Treat Out of scope phrases as Missing
- Snapshot Login / Projects / Users List solely to confirm mapped controls
- Emit `usedBy` with only `title` / `testCaseId` and an empty or missing `refs` array
- Omit `use` (codegen must know which method to call at that step)

## References

- [mapping-rules.md](mapping-rules.md)
- [report-template.md](report-template.md)
- [inventory-schema.json](inventory-schema.json)
- [../normalize-testtrack-scenario/schema.json](../normalize-testtrack-scenario/schema.json)
- [../normalize-testtrack-scenario/ui-map.json](../normalize-testtrack-scenario/ui-map.json)
- [../normalize-testtrack-scenario/phrase-templates.md](../normalize-testtrack-scenario/phrase-templates.md)
- [../normalize-testtrack-scenario/openapi-notes.md](../normalize-testtrack-scenario/openapi-notes.md)
- [../autotest-gap-implementer/SKILL.md](../autotest-gap-implementer/SKILL.md) — implement Missing/Partial (including cleanup APIs) from `.inventory.json`
- [../autotest-scenario-codegen/SKILL.md](../autotest-scenario-codegen/SKILL.md) — uses cleanup symbols + `cleanupOrder` in afterAll
