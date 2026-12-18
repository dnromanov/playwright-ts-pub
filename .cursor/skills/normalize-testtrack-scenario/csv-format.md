# TestTrack import CSV

## Status: DISABLED

**CSV generation is currently off.** Normalize writes approval MD + JSON only under `reports/<ddMMyyyy>/`. Do **not** emit CSV unless the user (or a future skill change) explicitly re-enables it.

When re-enabled, write beside the JSON with the **same stem**:

`reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.csv`

Keep the rules below intact — they are the source of truth for the CSV layout.

---

Same project-wide rules as `SKILL.md`. Named examples elsewhere do not limit these column rules.

Header (exact, quoted):

```text
"Folder","Title","Type","Priority","Status","References","Summary","Preconditions","Steps","Expected results"
```

One header row + N data rows (`N = scenarios.length`). Quote every cell. Embed newlines inside quoted Steps/Expected.

| Column | Rule |
|---|---|
| Folder | Caller `folderPath` (full breadcrumb). Never `Tn_`. |
| Title | Renamed scenario title with leading `T\d+_` stripped. Never invent a prefix. (Raw MCP title is only in JSON `source.originalTitle`.) |
| Type, Status | From source case fields (unless another skill rule changes them). |
| Priority | **Proposed** value from normalize **Priority** rules (`Critical` \| `High` \| `Medium` \| `Low`), after approval — not a blind copy of MCP. Show MCP → proposed in the approval report. |
| References | Comma-separated, e.g. `TT-20` |
| Summary | Normalized intent (one sentence). Plain text; no tables. Prefix with `[not_automatable] ` when the scenario has any `not_automatable` step (see SKILL.md **Unmappable steps**). |
| Preconditions | Numbered `1. …` lines. Multi-entity creates: intro line + `- ` bullet sublist (newlines inside the cell). Plain text; no tables. |
| Steps | `[1] …` then blank line then `[2] …` (atomic action phrases). Plain text; no tables. |
| Expected results | Same outer numbering as Steps (`[1]` matches step 1). Inside each `[n]` block: numbered checks `1. …` / `2. …` on new lines; similar checks as `- ` bullet sublists. Plain text; no tables. |

All four prose columns are **plain text**. Do not emit markdown/HTML tables or `| col |` rows. Prefer intro + bullet sublists for multi-entity creates and similar multi-checks (not semicolon-run lists).

`csvTitleFromTestTrackName(rawTitle)`: if `^T\d+_(rest)` return `rest`, else `rawTitle`. Apply to the **renamed** title, not to `source.originalTitle`.
