# Report template

Write under `reports/<ddMMyyyy>/` per [SKILL.md](SKILL.md) **Reports date folder**.

| Artifact | Filename |
|----------|----------|
| Site-alignment approval | `{stem}.fixer.md` |
| Loop / Apply summary | `{stem}.fixer.applied.md` |

Never write bare `{stem}.md` without `.fixer`.

## Site-alignment approval (`{stem}.fixer.md`)

```markdown
# Autotest Codegen Fixer report

- **Spec(s):** `{path}`
- **Upstream codegen (optional):** `{path|omitted}`
- **Stem:** `{stem}`
- **Generated:** {ISO-8601}

## How to approve

1. Uncheck `- [ ]` to skip a site-alignment row.
2. Comment overrides if needed.
3. Reply **approve** to apply checked, non-blocked site-alignment rows.
4. Automation bugs are fixed in the Fix loop without this gate.

## Scenario logic (must remain)

- {one line per scenario/test intent under repair}

## Findings

### `automation_bug` (fixed immediately — informational)

| Test | Root cause | Patch |
|------|------------|-------|
| `T4_…` | … | `file` + brief |

### `site_alignment` (needs approve)

- [x] **`T13_…`** — {intent preserved}
  - **Evidence:** {log / MCP / UI observation}
  - **Current expect:** …
  - **Proposed expect / transform:** …
  - **Files:** `tests/…`, optional `ui/…`
  - **Comments:**

### `product_defect` / `blocked`

| Test | Why | Next step |
|------|-----|-----------|
| … | … | … |

## Do not greenwash

Confirm no asserts were removed solely to pass.
```

## Applied summary (`{stem}.fixer.applied.md`)

```markdown
# Autotest Codegen Fixer applied

- **Spec(s):** `{path}`
- **Stem:** `{stem}`
- **Applied:** {ISO-8601}

## Automation fixes (no approve)

| Test | Change |
|------|--------|
| … | … |

## Site-alignment applied (after approve)

| Test | Change |
|------|--------|
| … | … |

## Still blocked

_None._ | {list}

## Verification

`npx playwright test {spec} --project=ui` → {passed/failed summary}
```
