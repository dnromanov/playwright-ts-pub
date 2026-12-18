# Report template

Write under `reports/<ddMMyyyy>/` where `ddMMyyyy` is the **leading date from the
deduped source stem**, not today.

**Stem:** deduped basename without `.json`/`.md`, strip trailing `.deduped` /
`.inventory` / `.implement` / `.applied` / `.codegen` (repeat).

| Artifact | Filename |
|----------|----------|
| Analyze (approval) | `{stem}.codegen.md` |
| Apply | `{stem}.codegen.applied.md` |

Never write bare `{stem}.md` or stacked `ddMMyyyy_HHmm_{stem}.codegen.md`.

Example input  
`09102026_153513_ai_normalization_project-not_normalized-view-all-users.deduped.json`  
→  
`.cursor/skills/autotest-scenario-codegen/reports/09102026/09102026_153513_ai_normalization_project-not_normalized-view-all-users.codegen.md`

## Approval report body

```markdown
# Autotest Scenario Codegen report

- **Source deduped:** `{path}`
- **Source inventory:** `{path|omitted}`
- **Stem:** `{stem}`
- **Scenarios:** {n}
- **Generated:** {ISO-8601}

## How to approve

1. Uncheck `- [ ]` to skip a scenario or file.
2. Fill **From-system values** below (required before Apply when listed).
3. Comment path overrides if needed.
4. Reply **approve** to write checked, non-blocked specs.

## Feature plan

| Field | Value |
|-------|--------|
| folderPath | `Domain Level > User Management > View all users` |
| Target spec | `tests/ui/domainLevel/userManagement/viewAllUsers.spec.ts` |
| Kind | ui \| api |
| Acronym | `DLUMVAU` |
| Postfix | **runtime** `randomPostfix()` — unique per Playwright run (not baked in) |
| Feature project | `create` `DLUMVAU_${featurePostfix}` \| `skip` — {reason} |
| File action | **new** \| **append** |

## From-system values

| Flag | Scenario(s) | Value (user) |
|------|-------------|--------------|
| `[FROM_SYSTEM: …]` | … | _awaiting_ |

(or `_None._`)

## Scenarios

### `{title}` (`testCaseId`)

- [x] Include
  - **test() title:** `{title}`
  - **Setup:** …
  - **Steps → calls:** (from inventory `use` / repo)
    - precondition `index=1` → `await UserApi.addUser(…)`
    - step `sourceOrder=0` action → `await pageHeader.headerTabLink('Administration').click()`
  - **Tokens:** `[RANDOM_POSTFIX]` → runtime `featurePostfix` (unique per run); …
  - **Comments:**

(repeat)

## Chrome / search / sort honesty

| Scenario | Check | Plan |
|----------|-------|------|
| e.g. open user details → see name | User Details header (not PageHeader) | `UserDetailsHeader.userNameLabel` |
| e.g. exact name search | contains-only live UI | Blocked **or** contains asserts + note (not claimed exact) |
| e.g. sort both directions | click1 direction unverified | TBD for fixer **or** live-verified desc/asc |

(or `_None — matrix N/A for api-only._`)

## Blocked

| Item | Reason | Ask |
|------|--------|-----|
| inventory Missing `UserApi` | gap not implemented | run autotest-gap-implementer |
| `[FROM_SYSTEM: Identity Server email]` | needs user value | supply value above |
| exact search vs contains-only UI | cannot preserve exact intent | product change or accept Blocked |

(or `_None._`)

## Out of scope

| Scenario | Phrase |
|----------|--------|
| … | `not_automatable` … |

(or `_None._`)

## Cleanup plan (afterAll, reverse OpenAPI order)

| # | entityKind | apiMethod | operation | removeBefore |
|---|------------|-----------|-----------|--------------|
| 1 | … | `…` | delete | … |
| … | project | `ProjectApi.archiveProject` | archive | … |

Evidence: inventory `cleanupOrder` / OpenAPI path / openapi-notes.

## Apply checklist

- [ ] Create/append checked `tests/**/*.spec.ts` only
- [ ] Sequential describe (no mode:serial) + beforeAll/afterAll per codegen-rules
- [ ] Runtime token helpers: `randomPostfix()` (unique per run) + dates/weekday/auto-number
- [ ] Cleanup: OpenAPI reverse-order delete/deactivate/archive (children → parents)
- [ ] Write `{stem}.codegen.applied.md`
```

## Applied report body

```markdown
# Autotest Scenario Codegen — applied

- **Source deduped:** `{path}`
- **Approval report:** `{mdPath}`
- **Applied at:** {ISO-8601}

## Created

| Path | Tests added |
|------|-------------|
| `tests/ui/…/viewAllUsers.spec.ts` | T1_…, T2_… |

## Patched (appended)

| Path | Tests added |
|------|-------------|
| … | … |

## Skipped

| Scenario / item | Reason |
|-----------------|--------|
| … | unchecked / blocked / missing From-system |

## Notes

…
```
