# Approval report template

Write one Markdown file per normalize run under `reports/<ddMMyyyy>/`
(`ddMMyyyy` = local calendar date of the run). Create the date folder if missing.

Filename: `ddMMyyyy_HHmm_<runSlug>.md` (local time; add seconds if collision).

Full path example:
`.cursor/skills/normalize-testtrack-scenario/reports/09102026/09102026_1436_<runSlug>.md`

Do **not** write `reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.json` until the user **approves** (same stem as this MD file).
CSV emit is **DISABLED** (rules in [csv-format.md](csv-format.md) kept for later). Do **not** write under `.ai/normalized/`.
Do **not** write reports at the flat `reports/` root.

```markdown
# Normalize TestTrack Scenario — approval report

- **Run slug:** `{runSlug}`
- **Generated:** {ISO-8601}
- **MCP:** `{mcpServer}`
- **Project:** `{projectName}` (`projectId={id}`)
- **Scope:** `{scopeName}` (`scopeId={id}`)
- **Folder:** `{folderPath}`
- **Scenarios normalized:** {n}
- **Blocked:** {n} ({titles or "none"})
- **Map proposals:** {n}

## How to approve

1. Review each scenario. Uncheck `- [ ]` **Include** to exclude it from JSON (and from CSV if CSV emit is re-enabled).
2. Review **Priority** proposal. Uncheck to reject the proposed Priority (comment the allowed value to use instead, or MCP will be kept if uncommented).
3. Review map proposals. Uncheck to skip that map edit; map apply still needs an explicit ask unless you approve map items in the same message as approve.
4. Add comments under any item if needed.
5. Reply in chat that you **approve** (writes JSON for scenarios that remain checked; CSV still DISABLED).

---

## Scenarios

### S001 — `{title}`

- [x] **Include** in JSON *(and CSV if re-enabled)*
- **testCaseId:** {id}
- **Rename:** `{originalTitle}` → `{title}`
- [x] **Priority:** `{mcpPriority}` → `{proposedPriority}`
  - **Rationale:** …
- **Type / Status / References:** {…}
- **Intent (Summary):** …
- **Ambiguities on this scenario:** {codes or "none"}

**Preconditions**
1. …
   - … *(entity bullets when multi-create)*
2. …

**Steps / Expected**
1. …
   **Expected:**
   1. …
   2. …
      - … *(similar-check bullets)*
2. …
   **Expected:**
   1. …

**Comments:** *(user)*

### S002 — …

---

## UI map proposals

### M001 — `{code}` (e.g. ui_map_missing)

- [x] **Propose apply** to `ui-map.json` (only if user also approves map apply)
- **Proposed name / patch summary:** …
- **Evidence:** … *(for UI pages/modules/controls: Gate 4 this-launch snapshot path and/or `ui/` locator/method path — not examples.md / skill prose alone)*
- **Used in scenarios:** S001, …
- **Comments:** *(user)*

### M002 — …

*(or: "None")*

---

## Blocked scenarios

| originalTitle | testCaseId | Reason / question |
|---------------|------------|-------------------|
| … | … | … |

*(or: "None")*

---

## Write checklist (agent — after approval only)

- [ ] Read report; drop unchecked scenarios
- [ ] Write `reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.json` (same stem as this report)
- [ ] *(DISABLED)* Write `…/ddMMyyyy_HHmm_<runSlug>.csv` per csv-format.md — skip unless CSV emit re-enabled
- [ ] Apply ui-map.json only for checked map items **and** explicit map approval
- [ ] Delete `reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.snapshots/` (this launch only)
- [ ] Chat: output path + excluded scenario ids
```

