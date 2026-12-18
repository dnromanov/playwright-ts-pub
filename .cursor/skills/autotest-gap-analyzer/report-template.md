# Report template

Write one Markdown file per Analyze run under `reports/<ddMMyyyy>/`.
Create the date folder if missing.

**Reports date folder:** `ddMMyyyy` = **leading date from the source filename / stem**
(digits before the first `_`), **not** today’s calendar date.
Example: Analyze on 11 Oct 2026 of a `09102026_…` deduped JSON → `reports/09102026/`, not `reports/11102026/`.

**Stem:** input basename without `.json`/`.md`, then strip trailing `.deduped`
/ `.inventory` / `.implement` / `.applied` (repeat). Keep the upstream timestamp
in the stem — do **not** prepend a new `ddMMyyyy_HHmm_`.

Filename: `{stem}.inventory.md`  
Companion JSON (same stem): `{stem}.inventory.json`

Full path example (input `09102026_153513_ai_normalization_project-not_normalized-view-all-users.deduped.json`):
`.cursor/skills/autotest-gap-analyzer/reports/09102026/09102026_153513_ai_normalization_project-not_normalized-view-all-users.inventory.md`
`.cursor/skills/autotest-gap-analyzer/reports/09102026/09102026_153513_ai_normalization_project-not_normalized-view-all-users.inventory.json`

Do **not** write `ddMMyyyy_HHmm_{stem}.inventory.*` (stacked stamps).  
Do **not** write reports at the flat `reports/` root. Do **not** write under `.ai/normalized/`.  
Do **not** write `*.deduped.inventory.md` or `*.deduped.inventory.json`.

```markdown
# Autotest Gap Analyzer report

- **Source JSON:** `{path}`
- **Stem:** `{stem}`
- **Scenarios:** {n}
- **Generated:** {ISO-8601}

## Summary

| Status | Count |
|--------|------:|
| Ready | {n} |
| Partial | {n} |
| Missing | {n} |
| Out of scope | {n} |
| **Total symbols** | {n} |

| Kind | Ready | Partial | Missing |
|------|------:|--------:|--------:|
| page | | | |
| module | | | |
| control | | | |
| uiMethod | | | |
| api | | | |
| apiMethod | | | |
| entity | | | |
| config | | | |
| fixture | | | |

## Ready

| Kind | Symbol | Path | Evidence | Used by (scenario → step → use) |
|------|--------|------|----------|----------------------------------|
| … | … | `ui/pages/….ts` | `export class …` | `T2_…` (92521) · step `sourceOrder=3` action → `await usersTable.searchIcon('User name').click()` |

## Partial

| Kind | Symbol | Proposed path | Proposed signature | Evidence (existing) | Used by (scenario → step → use) |
|------|--------|---------------|--------------------|---------------------|----------------------------------|
| … | … | `ui/pages/UsersListPage.ts` | `async filterByName(name: string): Promise<void>` | class exists; method missing | `T2_…` (92521) · step `sourceOrder=2` action → `await usersListPage.open()` |

## Missing

| Kind | Symbol | Proposed path | Proposed signature | Used by (scenario → step → use) | Derived from (sample) |
|------|--------|---------------|--------------------|----------------------------------|------------------------|
| … | `UserApi` | `api/UserApi.ts` | `export class UserApi extends BaseApi { static async addUser(…) }` | `T1_…` (92520) · precondition `index=1` → `await UserApi.addUser(entity)` | `Via TestTrack API: Users…` |

When a symbol has many refs, list each on its own line inside the Used by cell
(or footnote under the table). Do **not** omit `sourceOrder` / `index` or `use`.

## Cleanup APIs (purpose = cleanup)

Symbols needed to tear down entities created by these scenarios. Classify against
`api/` + OpenAPI (delete → deactivate/archive → else Out of scope).

| Status | Kind | Symbol | Proposed path | OpenAPI / evidence | Used by |
|--------|------|--------|---------------|--------------------|---------|
| Ready/Partial/Missing/Out of scope | apiMethod | `TestScopeApi.deleteTestScope` | `api/TestScopeApi.ts` | `DELETE /api/v1/testscopes/{id}` | `T…` · cleanup → `await TestScopeApi.deleteTestScope(id)` |

### cleanupOrder (children → parents)

| # | entityKind | symbol | operation | removeBefore |
|---|------------|--------|-----------|--------------|
| 1 | folder | `FolderApi.deleteFolder` | delete | testCase, … |
| 2 | testScope | `TestScopeApi.deleteTestScope` | delete | folder, testRun, … |
| … | project | `ProjectApi.archiveProject` | archive | … |

## Out of scope

| Scenario | testCaseId | Phrase |
|----------|------------|--------|
| … | … | … |

(Include cleanup-impossible entities here when OpenAPI has no delete/archive/deactivate.)

## ui-map gaps

| Needed name | Kind (page/module/control) | Proposed map name | Proposed code symbol | Used by (scenario → step → use) |
|-------------|----------------------------|-------------------|----------------------|----------------------------------|
| … | … | Title Case | PascalCase / field | … |

## Notes

- Read-only analysis. No codegen. No TestTrack writes.
- Pair: `{sameStem}.inventory.md` + `{sameStem}.inventory.json` (only `.inventory` postfix on both — not `.deduped.inventory`)
- Inventory `schemaVersion` **1.2.0**: `usedBy.refs` include step/precondition/cleanup + `use`; cleanup items set `purpose: "cleanup"`; optional `cleanupOrder`
```
