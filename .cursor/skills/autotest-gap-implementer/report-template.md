# Report template

Write one Markdown file per Analyze run under `reports/<ddMMyyyy>/`.
Create the date folder if missing.

**Reports date folder:** `ddMMyyyy` = **leading date from the source filename / stem**
(digits before the first `_`), **not** today’s calendar date.
Example: Analyze on 11 Oct 2026 of a `09102026_…` inventory → `reports/09102026/`, not `reports/11102026/`.

**Stem:** input basename without `.json`/`.md`, then strip trailing `.inventory`
/ `.implement` / `.applied` / `.deduped` (repeat). Keep the upstream timestamp in
the stem — do **not** prepend a new `ddMMyyyy_HHmm_`.

This skill’s postfix is **`.implement`** (like `.deduped` / `.inventory`):

Filename (approval): `{stem}.implement.md`  
After Apply: `{stem}.implement.applied.md`

Never write bare `{stem}.md` without `.implement`.  
Do **not** write `ddMMyyyy_HHmm_{stem}.implement.md` (stacked stamps).

Full path example (input `09102026_153513_ai_normalization_project-not_normalized-view-all-users.inventory.json`):
`.cursor/skills/autotest-gap-implementer/reports/09102026/09102026_153513_ai_normalization_project-not_normalized-view-all-users.implement.md`
`.cursor/skills/autotest-gap-implementer/reports/09102026/09102026_153513_ai_normalization_project-not_normalized-view-all-users.implement.applied.md`

Do **not** write at the flat `reports/` root. Do **not** write under `.ai/normalized/`.

## Approval report body

Use this skeleton:

```markdown
# Autotest Gap Implementer report

- **Source inventory:** `{path}`
- **Stem:** `{stem}`
- **Selected items:** {missingN} missing + {partialN} partial
- **Generated:** {ISO-8601}

## How to approve

1. Uncheck `- [ ]` to skip an item.
2. Comment path/signature overrides under an item if needed.
3. Reply **approve** to implement remaining checked, non-blocked items.

## Implementation plan

Group by target file. Default checkboxes checked.

### `{proposedPath}` — **new** | **patch**

- [x] `{kind}` `{symbol}` — `{missing|partial}`
  - **Signature:** `{proposedSignature}`
  - **Evidence:** ui-map / repo path / OpenAPI / **live MCP** (required for new/changed
    control locators: selector + observation). Never pre-existing yml. Never “typical PrimeNG”.
  - **Notes:** …
  - **Comments:**

(repeat items that land in this file)

## Upsert audit (`add*` / create apiMethods)

| Method | Stable key | Exists / list | On exists | On archived / inactive | On missing |
|--------|------------|---------------|-----------|------------------------|------------|
| `UserApi.addUser` | email | `POST …/user/exists` | PUT + id | n/a or deactivate path | POST |
| `ProjectApi.addProject` | name | `POST …/project/all` filters | reuse id | restore **with evidence** or Blocked | POST |

(or `_None — no create methods in this plan._`)

## Blocked

| Symbol | Reason | Ask |
|--------|--------|-----|
| … | … | … |

(or `_None._`)

## Apply checklist

- [ ] Create/patch checked TypeScript sources
- [ ] Update TestContext registrations
- [ ] Write new yml under `{stem}.implement.snapshots/` only if inconsistent or new entity (once per screen this Apply)
- [ ] Post-Apply locator smoke ([post-apply-smoke.md](post-apply-smoke.md))
- [ ] Write `{stem}.implement.applied.md`
- [ ] Delete `{stem}.implement.snapshots/`
```

## Applied report body (after Apply)

```markdown
# Autotest Gap Implementer — applied

- **Source inventory:** `{path}`
- **Approval report:** `{mdPath}`
- **Applied at:** {ISO-8601}

## Created

| Path | Symbols |
|------|---------|
| … | … |

## Patched

| Path | Symbols |
|------|---------|
| … | … |

## Skipped

| Symbol | Reason |
|--------|--------|
| … | unchecked / blocked / … |

## New yml (Apply) — under `{stem}.implement.snapshots/` (deleted after Apply)

| Path | Reason |
|------|--------|
| … | inconsistent / new entity on located page |
| _none_ | |

## Locator smoke

| Symbol / locatorSpec | Result | Notes |
|----------------------|--------|-------|
| … | pass / fail | … |

## Notes

…
```
