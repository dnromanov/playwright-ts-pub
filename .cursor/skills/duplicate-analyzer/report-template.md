# Report template

Write one Markdown file per Analyze run under `reports/<ddMMyyyy>/`.
Create the date folder if missing.

**Reports date folder:** `ddMMyyyy` = **leading date from the source filename / stem**
(digits before the first `_`), **not** today’s calendar date.

**Stem:** input basename without `.json`/`.md`, then strip trailing `.deduped`
(and `.inventory` / `.applied` if present). Keep the upstream timestamp in the
stem — do **not** prepend a new `ddMMyyyy_HHmm_`.

Filename: `{stem}.deduped.md`  
After Apply: `{stem}.deduped.json` (same stem).

Full path example (input `09102026_1436_ai_normalization_project-not_normalized-view-all-users.json`):
`.cursor/skills/duplicate-analyzer/reports/09102026/09102026_1436_ai_normalization_project-not_normalized-view-all-users.deduped.md`

Do **not** write `ddMMyyyy_HHmm_{stem}.deduped.*` (stacked stamps).  
Do **not** write reports at the flat `reports/` root. Do **not** write plain `{stem}.md` without `.deduped`.  
Matching `.deduped.csv` is **DISABLED** (normalize `csv-format.md` rules kept for later).

```markdown
# Duplicate Analyzer report

- **Source JSON:** `{absoluteOrRepoPath}`
- **Stem:** `{stem}`
- **Scenarios:** {n}
- **Generated:** {ISO-8601}
- **MCP (phase 3):** `{mcpServer}` · projectId `{projectId}` · scopeId `{scopeId}`
- **Automated cases scanned:** {count}

## Summary

| Phase | Proposed removals |
|-------|-------------------|
| 1 Intra-scenario | {n1} |
| 2 Intra-bundle | {n2} |
| 3 Vs Automated | {n3} |
| **Total** | {n} |

**Zero-step after apply:** {list titles / testCaseIds or "none"} → Status **Rejected** on apply.

## How to approve

1. Review each item. Uncheck `- [ ]` to **exclude** a removal.
2. Add comments under an item if needed.
3. Reply in chat that you **approve** (applies all items that remain checked).

---

## Proposed removals

### R001 — Phase {1|2|3}

- [x] **Remove** from `{title}` (`testCaseId={id}`)
- **Unit:** precondition | step (`sourceOrder={n}` / precondition index `{n}`)
- **Action:** …
- **Expected:** *(show numbered checks / bullet sublists when present; omit for precondition-only)*
- **Keeper:** …
- **Dependency note:** … *(or "none"; may note which expecteds to omit vs keep)*
- **Merge suggestion:** *(required when merge applies)* the **full** post-merge `action.raw` string — e.g. `Click the 'Search' icon on 'User name' column header on the 'Users' table. Set a partial value, e.g. 'Joh', in the 'Search' textfield and click the 'Search' button on the 'Search container'`. Do **not** write only “Fold into the following step…”. Use `none` when no merge.
- **Comments:** *(user)*

### R002 — …

---

## Phase 3 Automated keepers (reference)

| testCaseId | title |
|------------|-------|
| … | … |

---

## Apply checklist (agent — after approval only)

- [ ] Build deduped bundle from checked items
- [ ] Reformat preconditions / expecteds (intro + `- ` bullets; numbered expected checks) — same as normalize
- [ ] Set Status Rejected where steps empty
- [ ] Write `reports/<ddMMyyyy>/{stem}.deduped.json` (same stem as this `.deduped.md`; folder = source leading date, not today)
- [ ] *(DISABLED)* Write matching `.deduped.csv` — skip unless CSV emit re-enabled
- [ ] Backup `sourceScenarios/` using normalize JSON stamp (`{normalizeStamp}_{folderId}.json`)
- [ ] TestCaseApi rewrite from that deduped JSON path
```
