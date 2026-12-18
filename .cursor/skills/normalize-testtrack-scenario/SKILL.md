---
name: normalize-testtrack-scenario
description: >-
  Fetches TestTrack test case(s) via a caller-specified MCP server using project
  name, scope name, and full folder breadcrumb; optional scenario name selects
  one case, omit it to normalize all cases in that folder leaf. Renames each
  case from summary/steps logic (keeps Tn_ when present; stores MCP title as
  source.originalTitle); entity prefixes come from the new title. Resolves UI
  names via ui-map.json; rewrites steps into standardized phrase templates;
  writes an approval MD report (checkboxes + comment slots) under
  reports/{ddMMyyyy}/; after user approval writes one NormalizedTestScenarioBundle
  JSON there (each source includes projectId, scopeId, testCaseId, originalTitle);
  CSV export rules remain documented but are DISABLED. Always re-evaluates Priority
  (Critical|High|Medium|Low) from scenario context and proposes it in the approval
  MD before apply. Or phrases / new names only in chat when the user asks not to
  write files.
  Proposes missing UI-map entries in the report and chat;
  never edits ui-map.json without approval. Discovers unknown UI via map → repo
  → OpenAPI relation walk → live UI last; persists field notes in
  openapi-notes.md. All skill instructions are project-wide
  (every folder/page/dialog/scenario); named cases in examples are
  illustrations only. Use when normalizing TestTrack scenarios,
  rewriting test cases into canonical phrases, or mapping UI names.
disable-model-invocation: true
---

# Normalize TestTrack Scenario

## Scope — every instruction is project-wide

**Every** rule in this skill and its linked files (`phrase-templates.md`, `examples.md`, `ui-map.json`, `openapi-notes.md`, `schema.json`, `csv-format.md`) applies to **the whole project**: every folder, page, dialog, module, and scenario. (`csv-format.md` rules stay valid but CSV **emit** is DISABLED — see **CSV output**.)

- Examples that name a case (`T6`, `T7`, `T10`), a folder (Internal user invitation), or a control (`'Add User' dialog`, `'Users table'`) are **illustrations** of the general rule. Apply the same rule to every similar situation (other dialogs, other pages, other folders).
- Do **not** treat any instruction as limited to the scenario, folder, or UI that happens to appear in the example.
- Do **not** single out one section (including form filling) as the only project-wide rule. Dialog postfix, keep-original-checks, `[FROM_SYSTEM: …]`, Identity Server, known values, `Open` pages only, blocked-submit mapping, sort, filters, and all other instructions have the same project-wide scope.

## Goal

Rewrite source TestTrack cases into map-backed phrase templates.

Default run produces an **approval MD report first**. Do **not** write the final
JSON until the user **approves** that report.

After approval, write the data file(s) per run (checked scenarios only), in the same date folder as the report, using the **same filename stem** as the approval MD:

1. `.cursor/skills/normalize-testtrack-scenario/reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.json` — `NormalizedTestScenarioBundle` with `scenarios[]` (**required**)
2. *(DISABLED)* same stem `.csv` — TestTrack import CSV per [csv-format.md](csv-format.md) — **do not write** unless CSV output is re-enabled

Plus the approval report (always written at end of normalize, before wait):

3. `.cursor/skills/normalize-testtrack-scenario/reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.md`

**Naming:** MD and JSON share one stem `ddMMyyyy_HHmm_<runSlug>` (local date folder + local time in the filename; add seconds on collision). On approve, write JSON by replacing the report’s `.md` with `.json` (same `ddMMyyyy_HHmm_<runSlug>`). Do **not** write bare `<runSlug>.json`.

### CSV output — DISABLED

CSV rules in [csv-format.md](csv-format.md) (columns, quoting, `Tn_` strip on Title, numbered Steps/`[n]` blocks, Priority/Summary mapping, etc.) remain the project rules for import CSV. **Emit is disabled:** do not write `.csv` on approve. To re-enable later: write `ddMMyyyy_HHmm_<runSlug>.csv` beside the JSON and follow `csv-format.md` for every checked scenario.

`ddMMyyyy` = local calendar date of the run (day, month, year). Create that date subfolder under `reports/` if missing. Do **not** write reports or JSON at the flat `reports/` root. Do **not** write under `.ai/normalized/`.

**Downstream skills** (duplicate-analyzer → gap-analyzer → gap-implementer) keep this leading date: their `reports/<ddMMyyyy>/` comes from the **source filename stem**, not from the day those skills run. Only normalize (origin of the stamp) uses “today”.

If the user asks for phrases only / no JSON: print the normalized scenario(s) in chat, still write the approval MD unless they also ask for no files / chat-only with no report; do not write JSON (and still do not write CSV while disabled).

If the user asks for **new scenario names only** / do not normalize / do not generate scenarios: run Fetch, then for each case propose a renamed title (see **Rename before normalize**); print the name mapping in chat; do **not** write phrase bodies, JSON, CSV, or approval MD.

Do not write automation code. Do not edit `ui-map.json` unless the user approved proposed additions (report checkboxes and/or a later turn).

**API calls during normalize:**
- **Forbidden:** MCP mutating **source** cases (`start_create_test_cases` / `start_edit_test_cases` on the not-normalized scope) unless the user explicitly asked to write back to TestTrack.
- **Allowed (lookup):** read `api/`, API Playwright tests, [openapi-notes.md](openapi-notes.md), and OpenAPI to decide seed phrases and dependency chains.
- **Allowed (execute):** product create/update/delete **only** when live UI discovery needs those entities on the stand. After discovery: best-effort cleanup via documented delete; otherwise leave uniquely named entities and report them in chat.

`runSlug` = slug of `projectName` + `scopeName` + `folderLeaf` (+ short scenario slug only when `scenarioName` was set).

## Required inputs

- `mcpServer` — required (exact MCP server name, e.g. `testtrack-auto`). No auto-detection.
- `projectName` — required (caller project; do not assume a seed project)
- `scopeName` — required (source / not-normalized scope)
- `folderPath` — required. Prefer full breadcrumb with ` > ` for nested folders (e.g. `Domain Level > Projects Management > Archive Project`). **Root folders** may hold cases directly: when the caller names only a root (e.g. `Project Level`), that name **is** the whole path — there is no ` > `. Treat `folderLeaf` = that root name and match MCP `folder` accordingly. Do **not** reject a root-only path or demand child breadcrumbs when cases live under the root.
- `scenarioName` — optional; omit to normalize every case in that folder leaf

Reject ambiguous leaf-only names that are **not** a known root and are missing parent segments when the leaf is nested. If zero matches, list nearby folder names from the scope (including roots that contain cases).

## Workflow

Copy and track:

```
- [ ] 1. Call tools on the provided mcpServer only
- [ ] 2. Validate folderPath; derive folderLeaf (segment after last ` > `, or the whole path when it is a root with no ` > `)
- [ ] 3. get_user_projects(query=projectName) → exact name; else stop with candidates
- [ ] 4. get_project_scopes(projectId, query=scopeName) → exact match
- [ ] 5. Fetch cases (see Fetch)
- [ ] 6. Rename each case (see **Rename before normalize**); derive entity prefixes from the **new** titles
- [ ] 6b. **Priority:** always re-evaluate and propose `Critical` | `High` | `Medium` | `Low` (see **Priority**); store MCP priority for the report; put the **proposed** value on the in-memory scenario `source.priority`
- [ ] 7. Names-only request: print old → new titles in chat; stop (no phrases, no files)
- [ ] 8. For each case: inventory pages/modules/controls/entities → compare to ui-map.json
- [ ] 9. Discovery gates for gaps (see **Discovery gates**): map → repo code → API/OpenAPI relation walk → live UI last (run-scoped yml snapshots; never read pre-existing project yml). For any `ui_map_missing` page/module/control: confirm Gate 4 (or Gate 2 locator) evidence exists before writing the approval MD; do not propose controls from examples alone
- [ ] 10. Normalize each resolvable case (phrase-templates + every skill rule); collect map proposals; do not write the map
- [ ] 11. Blocked cases (unresolvable after all gates): stop that scenario, ask the user, continue siblings (see **Blocked scenario**)
- [ ] 12. Validate in-memory bundle (schema.json); reject tables in prose fields; do **not** write JSON yet
- [ ] 13. Write approval MD under reports/<ddMMyyyy>/ (see **Approval report**); include Priority source → proposed + rationale; chat: report path, scenario count, blocked list; **keep** run snapshots until approve
- [ ] 14. Stop for user review (checkboxes + comments). On **approve**: write JSON under reports/<ddMMyyyy>/ for scenarios that remain checked using **proposed** Priority (unless the user commented a different allowed value); *(DISABLED)* skip CSV unless emit re-enabled; apply ui-map only for map items that remain checked and the user approved; **delete** this run’s `*.snapshots/` folder
```

## Approval report

After normalizing (default and phrases-only-with-report), write:

`.cursor/skills/normalize-testtrack-scenario/reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.md`

Local calendar date folder `ddMMyyyy`, then filename with local time; if the file exists, use `ddMMyyyy_HHmmss_…`. Create `reports/` and `reports/<ddMMyyyy>/` if missing.

Follow [report-template.md](report-template.md). The report must include:

- Run metadata (`mcpServer`, project, scope, folderPath, runSlug)
- Per **scenario**: checkbox (default checked = include in JSON), `originalTitle` → `title`, `testCaseId`, **Priority:** `{mcpPriority}` → `{proposedPriority}` with a one-line rationale and a checkbox to accept the proposed priority (default checked), Type / Status / References, full normalized **Preconditions** and **Steps / Expected** (same layout as [examples.md](examples.md) chat form), **Comments** slot
- Per **ambiguity / ui_map_missing** (and similar): checkbox for proposed map change, proposed patch summary, evidence, **Comments** slot
- Blocked scenarios list (no include checkbox until unblocked)
- How to approve: uncheck to exclude; comment as needed (including a different Priority from the allowed set); reply **approve** in chat

**Approve** = write `reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.json` (same stem as the approval report) for scenarios still checked; for each included scenario set `source.priority` to the **proposed** value if its Priority checkbox is still checked, else keep the user’s commented allowed value or the MCP value if they rejected the proposal without specifying another; do not edit `ui-map.json` unless map-proposal checkboxes remain checked **and** the user also asked to apply the map (or clearly approved map items in the same message). **CSV emit DISABLED** — do not write `.csv` (rules kept in [csv-format.md](csv-format.md)). After a successful approve write, **delete** `reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.snapshots/` (this launch’s ymls only). If the user abandons without approve, leave snapshots until a later approve or explicit cleanup.

Do **not** write JSON during the wait. Do **not** treat the report alone as permission to mutate TestTrack.

## Priority

**Always** assign Priority for every normalized scenario — do **not** blindly copy the MCP value.

Allowed values only: **`Critical`** | **`High`** | **`Medium`** | **`Low`**.

| Step | Rule |
|------|------|
| Evaluate | From the **normalized** scenario context (title, intent, preconditions, steps, risk, blast radius, whether it gates core access / data integrity / security). Use judgment; heuristics below are guidance, not a rigid matrix. |
| Record | Remember MCP/source priority for the approval report (`source → proposed`). |
| Emit (in memory / after approve) | Put the **proposed** value on `source.priority` once approved (and on CSV **Priority** if CSV emit is re-enabled). |
| Unclear | Still **propose** one of the four values in the MD with rationale; do not leave Priority empty. User can override in comments before approve. |

**Heuristics (non-binding):**

- **Critical** — security, auth bypass, data loss/corruption, or blockers that stop all further testing in the area.
- **High** — core happy-path access or primary business flow (login landing, open main lists, create primary entities).
- **Medium** — important but bounded behavior (filters, sort, validation, secondary navigation, role variations).
- **Low** — cosmetic, polish, rare edge cases, or narrow nice-to-have checks.

Reprioritize whenever the source Priority does not match that judgment (including when it already looks plausible — still re-evaluate and state the proposal).

## Rename before normalize

Before inventory, discovery, or phrase rewriting, **rename** every fetched non-normalized case from its **logic** (summary, preconditions, steps, expected results) — not from a literal copy of a vague or misleading MCP title.

- **New title** becomes JSON `title`, chat scenario heading, and (if CSV emit is re-enabled) the basis for CSV `Title` after stripping `T\d+_`.
- **Keep** a leading `T\d+_` prefix when the MCP title has one; do **not** invent a new prefix when none exists; do **not** renumber.
- Store the unchanged MCP title on `source.originalTitle`.
- Prefer a concise, Title-ish descriptive name that states the behavior under test (who/what/where when useful). Improve weak titles; keep a strong MCP title when it already matches the logic.
- **Entity names and scenario-scoped prefixes** are derived from the **new** title (see **Scenario-scoped entity prefix**), never from `source.originalTitle`.

## Fetch

MCP `folder` is leaf-only. Persist caller `folderPath` on `source.folderPath` (and in every CSV `Folder` cell if CSV emit is re-enabled). `source.folderName` = `folderLeaf`. Do not use `get_scope_folders` for matching. No subfolder recursion.

**scenarioName set:** `search_test_cases` → keep `folder == folderLeaf` → disambiguate by title (with or without `Tn_`) → one `get_test_case_by_id`.

**scenarioName omitted:** paginate `get_scope_test_cases` until exhausted; keep `folder` equals `folderLeaf` (case-insensitive). Zero matches → fail with nearby distinct folder names from the scope.

## Naming

Read [ui-map.json](ui-map.json) before rewriting.

- **Scenario phrases:** Title Case control/module/page names **without** the pattern word, always quoted: `'Header Tab' link`, `'User Name' label`, `'Search' textfield`, `'Projects' page`. **Every** dialog mention uses the word **dialog** after the quoted name: `'Add User' dialog is displayed`, `Click the 'Cancel' button on the 'Add User' dialog`. Never `on the 'Add User'` without `dialog`. **Pages** always use `page`. **Tables** always use `table`. **Tiles** always use **`tile`** after the quoted name (project-wide pattern word like `page` / `textfield` / `button` — not a map module named Tile; illustration: `'Settings module' tile with 'Bug Tracker Configuration' name on the 'Settings general' parent module`). Other modules use **`module`** after the quoted name when the bare name could be confused with a page or another type (e.g. `'User details' module` vs `'User Details' page` — never write `'User details' is displayed` alone). Prefer `on the '{moduleName}' module` / `on the '{tableName}' table` / `on the '{tileName}' tile` / `on the '{moduleName}' dialog` so the type is always clear.
- **`field` in the map:** camelCase + pattern suffix (`headerTabLink`). Never put `field` into phrases.
- Resolve via `name` then `aliases` (case-insensitive). Prefer map names over synonyms (`Projects` not `Home`).
- Split compound source steps into atomic phrases. Keep `sourceOrder`. Do not merge adjacent source steps or fold their expected results into one step. **Do not move source steps into preconditions** when the original flow puts that action in Steps — keep the same order unless a skill rule requires an extra setup step.
- Follow [phrase-templates.md](phrase-templates.md). Do not invent free-form UI prose when a template fits.
- **Keep every source check.** Rewrite names into templates; do not drop or absorb an original expected result, including exact validation-message text. Extra steps/checks are allowed (disabled `'Add'`, extra tabs, fill-other-fields) but **must not replace** a source check. Do not add restated-precondition checks (e.g. `'User Name'` / `'Admin Test'` when the source never asserted them).
- **Context header tabs (project-wide):** `'Header Tab' links` are shared on every project-context page, but **read the MCP title, summary, and preconditions first** to decide whether each tab click must start from a specific page — do not chain tabs from the last opened page when the scenario anchors elsewhere.
  - **Overview-anchored** (illustration: summary *"on the Project Overview page"*, preconditions *User is on the Project Overview page*, title *Tabs and Hyperlinks on Project Overview*): each header-tab check is a click **from `'Project Details'` / `'Overview'`**. After the first tab leaves overview, **return before the next tab click** — chain `Open the 'Project Details' page by URL for project '{projectName}'. Click the 'Header Tab' link …` (merge per **Merge auxiliary steps**). Same return before overview hyperlinks on `'Project overview'`.
  - **Section-navigation** (illustration: walk `'Releases & Results'` → `'Test storage'` → `'Settings'` without an overview anchor): click the next `'Header Tab' link` on the current project-context page — no return hop.
  - **Single-tab** cases (one header tab only): one click from the start page; no return step.
  - `'Releases & Results'`, `'Test storage'`, and `'Settings'` are **not** reachable from `'Projects'`, `'Users List'`, or `'Test Case Templates'` — open a project-context page first. `'Home'` opens `'Projects'`, not overview — do not use `'Home'` to return between overview-anchored tab checks.
- Follow [ui-map.json](ui-map.json) `navigation` for **names and control types**. There is no Administration page: source “Administration tab” → `'Header Tab' link` with `'Administration'` on `'Page header'`; source “Administration submenu” → `'Tabs list'` is displayed. If the source then clicks `'Users'` and separately observes the list, keep those checks as distinct steps — do not collapse them into the Administration click. Row actions on `'Projects table'`, `'Users table'`, and `'Templates table'` are **buttons** (`'View'`, `'Edit'`, `'Archive'`, `'Unarchive'`, `'Analytics'`, `'Copy'`, `'Activate'`, `'Deactivate'`). `'View' button` on `'Projects table'` opens `'Project Details' page`; `'View' button` on `'Users table'` opens `'User Details' page`; `'Analytics' button` on `'Users table'` opens `'User Analytics' page` (`'Profile'` and `'Activities'` tabs); `'Analytics' button` on `'Templates table'` opens `'Template Change Log' page`; `'Add Template' button` / `'Edit' button` / `'Copy' button` on `'Templates table'` open `'Add Template' page` / `'Edit Template' page` / `'Copy Template' page`. On `'Project Details'` the top bar is `'Page header'` (not a separate Project nav): `'Home' button`, `'Project Name'` label, and `'Header Tab'` links (`Overview`, `Releases & Results`, `Test storage`, `Reports`, `Settings`). `'Back'` on `'User Details header'`, `'User Analytics header'`, `'Change Log header'`, and `'Project overview'` is a **button**.
- **Navigation expected results:** when a step **redirects** to a page, assert `'{pageName}' page is opened.` and, when identity is meaningful, a header **value** phrase in **control → parent module(s) → condition** order (e.g. `'Project Name' label on the 'Page header' has '{projectName}' value.`, `'Page Title' label on the 'Administration header' has 'Administration' value.`, `'Page Title' label on the 'Login form' has 'Log In' value.`). Do **not** add a static `'Page Title' … 'Projects'` check after landing on Home. When there was **no** redirect and **no** identity rename, prefer `'{pageName}' page is displayed.` (or only the list/table asserts) — do not pair `page is opened` with a static page-title check. Use a header value assert when the scenario edited that identity (e.g. renamed user → `'User Name' label on the 'Page header' has '{newName}' value`). Table cell phrases remain allowed as extra checks when the source asserts the list.
- **Assert phrase order:** `'{controlName}' {pattern} on the '{parentModule}' [on the '{outerParent}' …] {condition}` (`has … value` / `is displayed` / `is enabled` / …). Prefer `'Page Title' label on the 'Administration header' has 'Administration' value` over `'Page Title' label has 'Administration' value on the 'Administration header'`.
- **Name equals value (project-wide):** do **not** assert `{identifier} with '{name}' name … has '{value}' value` (or equivalent) when `{name}` and `{value}` are the same string — locating by that name already implies the value. Applies to treeitems, list items, tabs, filters, dropdown options, labels, and any similar control. Instead: when **order does not matter**, assert `'{controlName}' with '{value}' value is displayed on …`; when **order matters**, assert `'{controlName}' with '{index}' index has '{value}' value on …`. Keep `name` + different `value` when they genuinely differ (illustration: `'Project name' cell has 'Alpha' value` on a table row; `'Page Title' label … has 'Administration' value`). For treeitems whose accessible name is the unprefixed folder/entity name but visible text includes a prefix, assert the **visible** text via `with '{value}' value is displayed` or index — never pair unprefixed `name` with prefixed `value`.
- **Dialogs** are modules named from gold titles (or the opener name when there is no header). In phrases they always take the **dialog** pattern: `'Add User' dialog`, `'Edit Project' dialog`. `'Edit' button` on `'Projects table'` (or `'Edit Project' button` on `'Project menu'`) opens `'Edit Project' dialog`. `'Archive' button` / `'Unarchive' button` on `'Projects table'` open `'Archive Project'` / `'Unarchive Project'` dialogs (`'Archive Project' button` / `'Unarchive Project' button` on `'Project menu'` also open those dialogs). `'Add Project' button` on `'Projects header'` opens `'Add Project' dialog`. `'Edit' button` on `'Users table'` (or `'User Details header'`) opens `'Edit User' dialog`. `'Add User' button` on `'Users table'` opens `'Add User' dialog`. `'Activate' button` / `'Deactivate' button` on `'Users table'` (Inactive / Active) open `'Activate User'` / `'Deactivate User'` dialogs (same from `'User Details header'`). `'Add Field' button` on `'Template body'` (on `'Add Template'`, `'Edit Template'`, or `'Copy Template'`) opens `'Add Field' dialog`.
- `'Clear filters'` / `'Clear filter'` → `'Clear Filter' button` on `'User filter'` (not `'Clear' button` on `'Search container'`). `'Clear'` on `'Search container'` is only the search-bar clear control.
- **Prefer the map / live UI over incomplete source.** If source under-counts controls that the map lists (`paramExamples`), emit the full map set. Do not keep a stale “two tabs” expected when the map has three.
- **Closed value lists:** if the source says to select one or some values from a small closed option set and the full set is known from the map/live UI (for example `'Type'` = `Internal`, `External`), normalize the scenario to cover **all** available values, not just one example from the source.
- **Parameterized modules/controls:** when a mapped module/control can appear more than once (for example `'User tag'`, `'Remove user'`, paginators, row actions, repeated dialogs/modules), prefer phrases with the concrete `name` or `index`, or for **table row** actions/checks the `where '{columnName}' cell has '{value}' value` form (see **Table row scoping**). Omit the parameter only when the UI guarantees there is no ambiguity because no such controls/modules are expected.
- **User filter:** three `'User Filter' button` names: `Active`, `Inactive`, `Invited`. Status-split cases must check all three names and click each. **Invited** users who have not accepted yet appear **only** on the `'Invited'` tab. If a scenario asserts that an invited user is listed on `'Users table'`, add a step: `Click 'User Filter' button with 'Invited' name on 'User filter'` before that listing check.
- **Sort:** if source does not name a direction, click the `'Sort' icon` once per direction and assert both ascending and descending order (first click → ascending, second click → descending, unless the map/UI shows otherwise). For **text** columns, assert alphabetical order. For **Date of creation** (and other backend timestamps the test cannot set), see **Creation-time order** below — do not invent or assert literal datetime values.
- **Rows Per Page / exact row count:** after selecting a value, assert both the `'Rows Per Page' dropdown` value and the actual number of rows on the table (e.g. select `'10'` → dropdown has `'10'` and `'Users' table` has `'10'` rows). To prove the table is **capped** at N (not merely showing all available rows), seed **at least N + 1** named entities (e.g. assert `'50'` rows → create **51** templates/users). Same rule for a default-N page size check.
- **Bring expected rows into view before list/table asserts (project-wide):** seeded entities (users, projects, templates, …) are reused across runs and may sit on a later paginator page or outside the default filter. Whenever a step’s **Expected** (or action) asserts that **named** values are listed / ordered / visible on a **table**, **list**, or **searchable dropdown**, and the ui-map (or live UI) offers a **Search** / filter control for that surface, insert a **Search (or filter) step first** so those values are on the current view — do **not** assume the first page shows them. Prefer a **unique shared subsequence** of the seeded names (scenario-scoped prefix, e.g. `'T7DSBNA'` for `T7DSBNA_Alice Sort` / `T7DSBNA_Bob Sort` / `T7DSBNA_Carol Sort`) on the most selective searchable column (`'User name'`, `'Project name'`, `'Template name'`, …). Illustration: before “Users … are listed on the `'Users' table`” / default sort order checks, add `Click the 'Search' icon on 'User name' column header on the 'Users' table` then `Set a partial value, e.g. 'T7DSBNA', in the 'Search' textfield and click the 'Search' button on the 'Search container'`. Skip only when Search/filter is impossible for that control (no column Search, non-filterable dropdown) or the scenario already applied an equivalent filter that keeps those rows visible. Same rule for Projects / Templates / other grids and for searchable dropdown option asserts.
- **Date of creation (date-only UI):** the grid often shows **date without time**. Entities created on the same calendar day share the same visible cell value, so **do not** assert sort by comparing `'Date of creation'` column cell texts. Assert **order of rows/entities** instead (automation uses create-order names). Phrases: `Check order of templates on 'Templates table'` / `Check order of values on '{tableName}' table`; expected e.g. `Values in the table are sorted by date of creation in descending order.` (plus the named create-order / reverse-create-order list).
- **Projects column:** values on `'Users' table` always come from `'User Details'` → `'User projects' table` (`'Project name'` + `'User role'`). If a scenario checks that column, do not only assert it is visible. Create users with assigned projects, check the `'Projects'` column, click `'View' button` on `'Users' table`, and assert the same pairs on `'User projects' table`.
- **Headerless columns:** if the grid has a column with **no header text** (illustration: `'Actions'` on `'Templates table'`), still list it in the map `columns` and in column-presence checks by its mapped name. Do **not** require checking the cell controls (row action buttons) when the scenario only verifies columns. Row action buttons need data rows; never assert those buttons when the scenario did not seed (and does not need) rows.
- **Projects table cell presence:** prefer `'{tableName}' table with '{name}' name has '{value}' value in '{columnName}' column` (e.g. `'Projects table' with 'Active' name has 'Alpha' value in 'Project name' column`) over “is displayed / is listed on the Projects table”. When the scenario checks **two or more columns on the same row**, scope with `where '{rowColumnName}' column has '{rowValue}' value` on the assert (illustration: `'Releases table' with 'Active' name has 'T6MRFSS_Shared Scope_[RANDOM_POSTFIX]' value in 'Related test scope' column where 'Release name' column has 'T6MRFSS_Release Two_[RANDOM_POSTFIX]' value.`) — do **not** emit separate unscoped column phrases that could match different rows.
- **Seeded projects:** every created/seeded project must include **status** (`'Active'` / `'Archived'`) and required fields (`name`; `description` when used). Do not seed a project with only a bare name when status matters for Active vs Archived tables.
- **Archived / Active Projects table Expand–Collapse:** `'Active'` is expanded by default (`'Collapse'` visible). `'Archived'` is collapsed by default (`'Expand'` visible). Expand and Collapse replace each other after click — use the control name that matches the **current** action (`Click the 'Expand' button…` to expand Archived; `Click the 'Collapse' button…` to collapse Active). Do not treat Expand as an alias of Collapse.
- **Do not duplicate setup actions:** if Preconditions already expanded a table, opened a dialog, or performed another setup click, do **not** repeat that same action in Steps (or again in Expected). Illustration: Expand `'Projects table' with 'Archived' name` in Preconditions → later steps only assert/act on the already-expanded table; do not Expand again before Yes/No or listing checks unless a prior step collapsed it or left the page.
- **Absorb redundant source expected:** when source step N restates what a later step already asserts with a concrete UI check (e.g. “restored for all users” = listed on Active, and step N+1 already asserts Active listing), drop the vague phrase — keep only the concrete check. Do not invent a second Expand/list pass to cover both.
- **Prefer existing project UI data:** follow **Discovery gates**. Use `ui-map.json`, `ui/`, then this launch’s run-scoped snapshots — **never** pre-existing project-root `*.yml` or `.playwright-mcp/*.yml` as references. Do **not** snapshot a mapped screen merely to re-list controls already in `ui-map.json` / `ui/`. **Do** open that same screen when any needed module/control/state on it is **not** mapped and not locator-proven (illustration: `'Users List'` is mapped but `'Paginator'` is not → Gate 4 for the paginator only; store `….snapshots/users-list-paginator.yml`). When data, control, or module **state/behavior** is unknown or uncertain → **investigate** (see **Do not assume — investigate**).

- **Do not assume — investigate (project-wide):** never invent or guess live data, control states, module states, validation/messages, enabled/disabled/readonly, selection, persistence, or seed outcomes. If the skill is not sure, **check on the UI** (and API/OpenAPI when the unknown is a seed/relation). Open the app with Playwright MCP **whenever** unsure — including mid-scenario — to verify the real state before writing phrases. Prefer a narrow live check over a silent assumption or a blocked scenario that could have been resolved by looking.

## Discovery gates (map → repo → API → UI)

For **every** unknown page, module, control, action, seed entity, **or uncertain runtime state** — not only login — stop at the first gate that answers the gap. If gates 1–3 leave any doubt about what the UI actually does or shows, go to Gate 4; do not normalize on assumption.

### Gate 1 — `ui-map.json`

Resolve names, patterns, navigation, notes. If the needed UI is fully mapped → normalize; do not open the browser for that screen.

### Gate 2 — Project code and artifacts

Before Playwright, search for **existence** evidence (stop when found):

1. [ui-map.json](ui-map.json) — already covered by Gate 1; re-check only if needed
2. `ui/pages`, `ui/modules`, `ui/controls` — locators and methods (illustration: `LoginPage.logIn`)
3. `tests/` — Playwright specs and API seed usage that prove a control/locator exists
4. **This launch only:** `reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.snapshots/*.yml` — reuse a snapshot created earlier in **this** normalize run (see **Run-scoped UI snapshots**). Do **not** read project-root `*.yml` or `.playwright-mcp/*.yml`.
5. `config.properties` / `TestConfig` / `TestUsers` — URLs, credentials, login personas

**Phrase syntax only** (do **not** treat a hit here as existence proof; do **not** stop discovery on these alone): [phrase-templates.md](phrase-templates.md), [examples.md](examples.md), this skill’s prose, [openapi-notes.md](openapi-notes.md) for API field notes only.

**Do not** snapshot or re-document a page/action whose locators or methods already exist in the repo (login, expand, open-by-URL, click helpers, and any future page objects).

### Gate 2 — what counts as “found” (project-wide)

**Existence of a page / module / control** is proven only by:

1. `ui-map.json` entry for that page/module/control (Gate 1), or
2. Repo locators / page-object methods under `ui/` (or equivalent) that target that control, or
3. **This launch’s** run-scoped snapshot that shows it (Gate 4 reuse)

**Not existence proof** (do **not** stop discovery on these alone):

- [examples.md](examples.md), [phrase-templates.md](phrase-templates.md), this `SKILL.md` prose
- Prior normalize reports / JSON, other folders’ MCP cases, or “gold” names copied from elsewhere
- Source TestTrack wording that invents a control name

Those files may still guide **phrase syntax** (quoted Title Case, pattern words, assert order) **after** existence is proven.

If Gate 1 has no entry and Gate 2 has no locator/method → the control/module is **unknown** → **Gate 4 is required** before emitting phrases that name it or filing `ui_map_missing` for it. Do **not** propose map controls from examples alone.

If Gate 2 has **locators/methods** that prove the control but the map is thin → normalize with proposed names; emit `ui_map_missing` with evidence citing the repo path; **do not** write the map.  
If there are **no** locators/methods and the map lacks the control → do **not** treat examples/skill notes as enough; go to Gate 4.

### Run-scoped UI snapshots

When Gate 4 needs a Playwright snapshot for a screen/entity:

1. Path: `reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.snapshots/<screenOrEntitySlug>.yml` (same stem as the approval MD; create the folder on first write).
2. **Once per launch, not per scenario:** if that file already exists in this run’s snapshots folder, **reuse it** for later scenarios in the same normalize batch (e.g. 15 scenarios sharing Login → one login snapshot).
3. A **new** normalize launch (new stem / different folder run) must **not** reuse another run’s snapshots — capture again if still needed after Gates 1–3.
4. Keep snapshots through the approval wait so evidence can be inspected. **Delete** the entire `ddMMyyyy_HHmm_<runSlug>.snapshots/` directory after a successful **approve** (JSON written). Ignore leftover checked-in root ymls; do not delete them.

### Gate 3 — API / OpenAPI relation walk

When seeds are needed (`Via TestTrack API: …`) or UI discovery needs entities prepared:

1. Find create/update/delete in `api/` clients, then Playwright API tests, then OpenAPI (**repo OpenAPI file first**; if none, live `https://api.example.test/v3/api-docs`).
2. Read the request schema. Treat `*Id` / nested info DTOs as **candidate** parents or mode flags — not every field is mandatory.
3. **Field-required resolution order:** [openapi-notes.md](openapi-notes.md) → working repo client/steps → OpenAPI `required[]` → if still unclear, **Blocked scenario** (ask, save note, continue later).
4. Recursively resolve parents until the chain is complete. Expand vague source lines (“a folder is created”, “open a test run page”) into the full seed list even when the source never named parents.
5. Auto-inserted parents use the **same scenario prefix + stable naming** rules as other API seeds (`[RANDOM_POSTFIX]` where those rules require it).
6. **Lookup vs execute:** if the skill will **not** open UI against those entities in this run → lookup only and emit phrases. If live UI needs them → execute the chain (repo client preferred; else OpenAPI + existing `api/auth`). Cleanup: best-effort delete when documented; else leave unique names and report.
7. Prefer an **existing** stand entity only for **discovery inspection** (learn URL/chrome); normalized scenarios still emit the full `Via TestTrack API:` seed chain for the test itself.

**Illustration — create folder:** `POST /api/v1/folders` needs `projectId`, `testScopeId`, `parentId`, `name` → seed project → empty scope → parent/root folder → target folder.

**Illustration — create test run:** `POST /api/v1/testrun` needs `projectId`, `releaseInfoDto`, `testScopeInfoDto`; `testCases` is optional → seed project → empty scope → release → test run (no folder/case unless something else requires them).

**Illustration — `copyTestScopeId`:** optional (see openapi-notes). Empty scope = omit field. Copy scope = set field to source scope id. If source says copy but names no source and none exist → create an empty source scope first, then the copy.

### Normalization login phrase (no browser for mapping)

When a scenario needs Admin (or another stand role), emit **`Log in as Admin`** — do **not** expand into Navigate / SSO / Email / Password steps unless the **source case** walks that path in Steps. Implementation uses `LoginPage.logIn` + `config.properties`; normalization does not re-verify those locators in the browser unless Gate 4 needs a live session for something else.

### Gate 4 — Live UI (when unknown or unsure)

Use for the unknown or **uncertain** control, page, data, or state. Reuse existing login/navigation methods. Prefer **live UI** over map/page-object conflict for phrase gold names; still **only propose** map changes until the user asks to apply. Feel free to open the UI at any time the skill is not sure — do not wait until every other gate is exhausted if a quick live check would prevent an assumption.

**Unknown map chrome (project-wide):** if the scenario needs a page, module, or control that is absent from `ui-map.json` and has no repo locator/method, open the live UI (Gate 4), write/reuse a run-scoped snapshot, then propose map names from **that** evidence. Skipping Gate 4 because examples or prior normalizations already used a name is **forbidden**.

**Thin source + unknown page (template):** source may be only `Log in as Admin` + `Open a {page}` + `{page} is opened`. Follow all gates; expand API seeds from OpenAPI; discover URL and page chrome; emit typed Open-by-URL and matching opened asserts (see phrase-templates). Canonical illustration: Test Run detail at `/projects/{projectId}/releases/{releaseId}/test-runs/{testRunId}` — see [examples.md](examples.md) **Thin source + unknown page**.

### Do not use Playwright when

- The needed names, locators, and **states** are already proven in `ui-map.json`, repo page objects/locators, or **this launch’s** run-scoped snapshot for **this** assert (no uncertainty)
- Skill notes / examples alone are **never** sufficient to skip Playwright for an unmapped page/module/control
- The scenario only needs `Log in as Admin` (or another stand persona) for **phrases** and no live state is under question

Do **not** skip Playwright merely because a screen is “mapped” if the **behavior** (enabled/disabled, selection, message presence/absence, persistence after refresh, option lists, etc.) is still unknown.

### Runtime flag formats from project data

Bare `[CURRENT_DATE]` is not enough when the UI shows a formatted string. Record the format from map notes or a **this-launch** snapshot and emit **`[CURRENT_DATE:<format>]`** (same pattern for `[CURRENT_DATETIME:…]`, `[AUTO_NUMBER:…]` when applicable).

- Illustration: Projects grid / Project Details shows `Date of creation: 28 Aug 2026` → **`[CURRENT_DATE:d MMM yyyy]`**
- Repeat the **same** flagged token (including `:format`) in every phrase that asserts that value
- Prefer map notes or this launch’s snapshot over a new live check when the format is already recorded for the run; use Playwright when still uncertain — do **not** read pre-existing project-root yml for the format

## Blocked scenario (unresolvable discovery)

Distinct from `[not_automatable]` (known UI that cannot express a source intent).

When map + repo + OpenAPI/notes + live UI still cannot resolve a page, control, field meaning, or seed chain:

1. **Stop that scenario only**; finish siblings in the batch.
2. Ask the user a concrete question (field purpose, URL, gold name, how to bootstrap).
3. Persist lasting answers in [openapi-notes.md](openapi-notes.md) (API field/relation notes) or propose map notes for UI — do not ask again once recorded.
4. Do **not** invent names or misuse `[not_automatable]` as a substitute for asking.

## Preconditions vs whole scenario

Use the Preconditions field for **where the case starts** and for **data setup**. Pull data setup from the whole case when steps search, filter, or need created rows.

- **Numbered preconditions (chat, report, JSON text, and CSV when enabled):** always number top-level Preconditions as `1. …`, `2. …` (same style as Steps). Never replace top-level numbering with a flat bullet-only list.
- **Entity / value sublists (project-wide):** when a precondition creates or lists **multiple** named entities (users, projects, templates, …), use an intro line then a **bullet sublist** (`- `) — one entity per bullet. Same for expected results that list multiple similar entities or similar checks (see **Expected formatting**).
- **Expected formatting (project-wide):** under each step, put **Expected** on its **own line**, then number each distinct check `1. …`, `2. …` (restart at 1 per step). Group **similar** checks under one numbered item with a bullet sublist (illustration: several users listed; several `'Search' icon` column checks). Do not pack unrelated asserts into one run-on sentence.
- **Multi-role same actions:** when the source covers several login personas with the **same** step pattern (e.g. Lead / User / Viewer log out, open menu, sort), put **only data setup** in Preconditions. Put each persona’s `Log in as …` and the repeated actions in **Steps** (one block per role). Do **not** leave only the first role in Preconditions while other roles appear only in Steps.
- **Strict reusable names (project-wide):** there is **no** delete API for seeded projects, users, or templates — tests **reuse** them. Every **precondition seed** phrase must use **concrete, stable names** (and emails / other identity fields when applicable). Never write bare counts such as `At least 20 users are created` or `At least 21 templates are created` without naming each entity. List every name the run will create or rely on.
- **Scenario-scoped entity prefix (project-wide):** every seeded project / user / template / API entity name must start with a **unique scenario prefix** so parallel scenarios do not collide on the stand. Derive `{prefix}` from the **new** scenario title (after **Rename before normalize**), not from `source.originalTitle`: `T{n}` + first letter of each word after `T{n}_` (ignore punctuation inside quotes), then `_`, then a short readable tail — illustration: `T1_Access Project Overview Page from Projects List` → prefix `T1APOPFPL` → project `'T1APOPFPL_Access Proj'`. Repeat the full prefixed name everywhere that entity is created or asserted.
- **Richer seeds for counters and lists (project-wide):** when a scenario checks a **count**, **list**, or **team role group**, seed **at least two or three** named entities (or one / two / three per role group) so asserts are not trivial `'0'`, `'1'`, or a single name unless the source explicitly requires that value. Illustration: team roles → one Lead, two QAs, three Viewers; active releases stat → three releases with three scopes / cases / runs each.
- **TestTrack API: create, do not copy (default):** seed by **creating** new named entities in Preconditions; prefix every API seed phrase with **`Via TestTrack API:`** (see **TestTrack API preconditions**). Follow **Minimal API seed chain** — do not pad with folder/case/run unless asserted. Copy an existing scope only when the **source scenario** requires copying. API preconditions run **before** `Log in as …` and before UI navigation steps.
- **Merge auxiliary steps (allowed, project-wide):** drop or combine **setup / navigation / return hops** that the **source scenario did not assert** when they exist only to reach the next mapped action. Prefer one step with chained phrases separated by `. ` (period + space). Illustrations:
  - Return hop: `Open the 'Project Details' page by URL for project '{name}'. Click the 'Bug Tracker' link on the 'Project overview' module.` — not a separate open step whose only expected result is `'Project Details' page is opened.`
  - Skipped walk: source starts on `'Users List'` and only checks a dialog — do not add Administration click-path steps the source omitted.
  - Overview-anchored tabs: `Open the 'Project Details' page by URL for project '{name}'. Click the 'Header Tab' link with 'Test storage' name on the 'Page header'.` — required when title/summary/preconditions anchor on Project Overview (see **Context header tabs**).
  - Section-navigation tabs: after landing on `'Releases & Results'`, the next step may be `Click the 'Header Tab' link with 'Test storage' name on the 'Page header'` without a return hop when the scenario is not overview-anchored.
  - Keep every **source** check as its own expected result; merging applies to **auxiliary** actions only, never to absorbing a source assertion.
- **Unique names on UI create (project-wide):** project / user / template **names** (and other uniqueness-constrained required fields) cannot be re-created with the same value; there is no delete API. When a scenario **creates** such an entity via UI (`'Add'` / `'Save'` / invite) and will assert that new row, do **not** hard-code a fully fixed name. Embed the literal token `[RANDOM_POSTFIX]` in the stable base name, e.g. `'Create New Proj Admin_[RANDOM_POSTFIX]'`. Repeat the **same** string (including `[RANDOM_POSTFIX]`) wherever that value is typed or asserted. A later autotest skill replaces `[RANDOM_POSTFIX]` per run. Optional/non-unique fields may stay concrete. Cancel / discard flows that must **not** persist still use concrete names without `[RANDOM_POSTFIX]`. Do **not** use `[FROM_SYSTEM: …]` for this case — that flag stays for Identity Server / Internal / other unresolved lookups.
- **Unique names for releases and test scopes (project-wide):** there is **no** delete API for **releases** or **test scopes** either. Any release / test scope name created in Preconditions (API) or Steps (UI `'Add Release'` dialog) must embed `[RANDOM_POSTFIX]` in the stable base name (illustration: `'T3CNETS_Release One_[RANDOM_POSTFIX]'`, `'T3CNETS_Scope One_[RANDOM_POSTFIX]'`). Alternatively, put `[RANDOM_POSTFIX]` on the **project** name when every entity in the run is created under that project — use one approach consistently within the scenario. Repeat the same flagged string everywhere that value is seeded, typed, or asserted.
- **Minimal API seed chain (project-wide):** create only entities the scenario **asserts** or that are strictly required by the **OpenAPI/repo relation walk** to reach the asserted state. **Release** may be created with an empty test scope (scope only, or scope + release link). **Test run** create needs project + release + scope per OpenAPI; `testCases` is optional — do **not** seed folder/case solely to create a run unless another assert needs them. **Test case** requires folder; **folder** requires test scope (+ parent folder as schema requires) — do **not** pad the chain. Copy scope only when the source requires copying (or when resolving a copy-mode field per [openapi-notes.md](openapi-notes.md)).
- **Form field presence (project-wide):** when the source checks **all fields** on a create/edit form (illustration: “form displays Release Name, Start Date, and related Test Scope”), emit a **display** check for **every** mapped control on that form — **required and optional** alike. Pair optional fields with `is displayed` and `is optional` (illustration: `'Start date' combobox on the 'Add Release' dialog is displayed. 'Start date' combobox on the 'Add Release' dialog is optional.`).
- **Multi-value table cells (project-wide):** when one cell lists **several** values (illustration: multiple release names in `'Release'` on `'Test scopes table'`), do **not** use two separate `has '{one}' value` / `has '{two}' value` phrases on the same row — that implies two cells. Prefer `contains '{value}' value` for each expected name in that cell, or a single `has '{fullCellValue}' value` only when the **entire** cell string (separators, order, spacing) is verified from project UI data (`ui-map.json` notes, this launch’s snapshot, or live UI).
- **Creation-time order:** the backend sets entity creation timestamps (often to millisecond precision). Tests **cannot** choose or assert the clock value. The UI `'Date of creation'` cell is often **date-only**, so same-day rows look identical — do not sort-check via that column’s text. When a scenario checks default or toggled sort by creation time, seed named entities **in a defined create sequence**, use an order-of-rows phrase (`Check order of templates on 'Templates table'`), state `Values in the table are sorted by date of creation in descending/ascending order.`, and prove with those **names** (newest-first → reverse of create order; oldest-first → create order). Do not put raw dates/times in expected results unless the source supplies a known fixed value.
- **`[CURRENT_DATE]` / runtime-resolved flags (project-wide):** when a value is **predictable at run time** but not fixed at normalization time — and does **not** require user intervention or reading arbitrary system state — use a dedicated flag with an explicit **format suffix**, not `[FROM_SYSTEM: …]`. Syntax: **`[FLAG:<format-or-pattern>]`** (illustration: `[CURRENT_DATE:d MMM yyyy]`, `[CURRENT_DATETIME:dd.MM.yyyy HH:mm]`, `[AUTO_NUMBER:\\d+]`). Derive `<format>` from map notes or this launch’s run-scoped snapshot first; use Playwright when still unknown — do **not** read pre-existing project-root yml. The autotest-creation skill resolves the flag before assert (same run, same timezone/format rules as the UI). Repeat the **same** flagged token everywhere that value is asserted. Do **not** use bare `[CURRENT_DATE]` when the UI shows a formatted string. Do **not** use `[FROM_SYSTEM: …]` for these.
- **Relative position:** to assert that one entity is above/below or “at the top” relative to others, seed **additional** named entities so the position is meaningful. A lone system row (e.g. `'base case'` alone) is not enough to prove pinning or relative order.

- **Pages only for `Open`:** if the user is already on a page, use `Log in as {role}` (when a role is implied) and `Open the '{pageName}' page`. Do not list the click-path (`'Header Tab'`, `'Users'` label, and similar).
- **Open by URL:** when the case starts on a deep page (e.g. `'User Details'`, `'Project Details'`, `'Test Run'`) and the source does not require walking the click-path in steps, prefer Open-by-URL in preconditions or steps. **Name each URL id by type** (run / release / project / scope / …) — see phrase-templates. The **opened** assert must mirror the same typed ids. Do not invent list → click walks only to reach that start page.
- **Never `Open` a module.** There is no `Open the '{moduleName}'`. If a dialog/module must be open before steps start, first `Open the '{pageName}' page` (or by URL), then add the opener clicks (e.g. Open the `'Users List'` page, then Click the `'Add User'` button on the `'Users table'`).
- Do **not** re-check that start page as step 1 unless the source itself has that check.
- **Do not pre-set the field under test.** If a step sets, clears, or leaves a field empty, that field must **not** appear in preconditions at all (no fill, no clear). Read the scenario name: empty-email → never set Email in preconditions; invalid-email → set Email only in the step; empty-name → never set Name in preconditions.
- If steps search or filter: **create those values first**. Create matching rows and any non-matching distractors that the expected results will name (listed / not listed) or otherwise assert (e.g. column `contain`). Write those rows as a **plain-text sentence list**, never a table. Do not pad with extra users that no expected result mentions.
- Exact match on a **non-unique** field (user name): create as many rows that share that exact value as the expected results will assert (typically several when the source is about multiple matches). Exact match on a **unique** field (email): one matching row is allowed; create similar non-matching rows only when an expected result asserts they are not listed (or reappear after clear).
- Status filters (`Active` / `Inactive` / `Invited`): create only users that expected results assert — those who must be **listed** on the clicked tab and any **not-listed** distractors from other statuses. Do not create extra users “per status” that steps never check.
- **Identity Server / system users:** outer resource, not controlled by this project. Data can be **imported into TestTrack**; it cannot be **exported from TestTrack to Identity Server**. Creating TestTrack users (API or UI) does **not** populate Identity Server — never do that to seed suggestions or SSO prefills. Any Identity Server email/name/SSO role uses `[FROM_SYSTEM: …]` (see **`[FROM_SYSTEM: …]` flags**).
- **Internal users cannot be created** by the test system (invitation/API seed creates External TestTrack users only). When a scenario needs an Internal user, do **not** invent name/email/role. Mark every Internal field with `[FROM_SYSTEM: …]`. External users that tests create use concrete values.
- **TestTrack API preconditions (project-wide):** when seed data is created **via TestTrack API** (projects, users, scopes, folders, cases, releases, runs), every such precondition phrase must start with **`Via TestTrack API:`** (illustration: `Via TestTrack API: project with '{projectName}' name … is created`). Do **not** use bare `Project with … is created` for API seeds. UI-only creates (Add Project dialog, invite flow) do **not** get this prefix. Build the chain via **Discovery gates → Gate 3** (schema relations + [openapi-notes.md](openapi-notes.md)) and **Minimal API seed chain** — not from memory alone. Name every entity; release and test scope names use `[RANDOM_POSTFIX]` (see **Unique names for releases and test scopes**). API seed phrases run **before** `Log in as …` and before UI navigation steps. OpenAPI: repo file if present, else `https://api.example.test/v3/api-docs` (Swagger UI: `https://api.example.test/swagger-ui/index.html`).
- **External link checks:** when the source expects a website to open but content cannot be checked, assert the **URL** opened (e.g. `URL 'https://example.com' is opened.`) after clicking the mapped link — do not mark `not_automatable`.
- **`[FROM_SYSTEM: …]` flags (project-wide):** every variable that **cannot** be chosen at normalization time — it must later be **resolved from the system** (Identity Server, existing Internal users, env/config, live stand) **or asked of the user** during autotest writing — **must** appear as `[FROM_SYSTEM: <what>]`. Do **not** use `[FROM_SYSTEM: …]` for `[CURRENT_DATE]`, `[CURRENT_DATETIME]`, `[WEEKDAY]`, `[AUTO_NUMBER]`, or similar predictable run-time values. Use a distinct description per variable (e.g. `[FROM_SYSTEM: Internal user name]`, `[FROM_SYSTEM: Internal user email]`, `[FROM_SYSTEM: Internal user TestTrack Role]`, `[FROM_SYSTEM: Identity Server email]`, `[FROM_SYSTEM: Identity Server email with Admin SSO role]`). Repeat the **same** flag wherever that value is typed or asserted. Do **not** invent sample emails/names for these. Do **not** use unmarked prose (`an Identity Server email`) as the only marker. A later autotest skill treats `[FROM_SYSTEM: …]` as “look up or ask the user.” **Reusable precondition seeds** stay concrete (`'Edit Save Ann'`, `'edit.save.ann@example.com'`, `'Tpl List Page 01'`). **Per-run unique UI creates** use `'Base Name_[RANDOM_POSTFIX]'` (see **Unique names on UI create**), not `[FROM_SYSTEM: …]`.
- **Created users always include `'TestTrack Role'`.** Every create/seed phrase must state `'Administrator'` or `'User'` TestTrack Role (global). Do not omit it. Do **not** create users expecting them to **log in** on the autotest stand (see **Login-capable users**).
- **TestTrack Role vs User role (project):** never confuse the two.
  - **`'TestTrack Role'`** (system-wide): controls **Administration** tabs and the **Projects** page chrome (including whether row `'Edit'` / header actions are allowed for that role). **Creatable** via Add/Edit User dropdown: only `'Administrator'` and `'User'`. **Predefined** stand roles used for login also include `'Viewer'`, `'Manager'`, and `'Lead'` (credentials in `config.properties` / env — same pattern as Admin). If source says TestTrack Role `'QA'`, normalize login/create to `'User'` (`Log in as User`; dropdown value `'User'`). Never emit `'QA'` as a `'TestTrack Role'` dropdown value.
  - **Which projects appear on the Projects list:** `'Admin'` sees **all** projects. `'Lead'`, `'User'`, and `'Viewer'` see **only projects assigned to them**. Project User role assignment does **not** change Administration/Projects **page permissions** (Edit allowed or not), but Lead/User/Viewer **must be assigned** to a project before any check that needs that project row or `'Project Details'`. Admin does **not** need assignment to see or open a project.
  - **User role** (per project): `'Viewer'`, `'QA'`, `'Lead'`, `'Administrator'` — controls rights **inside a project** only. Do **not** use assignment to explain why Admin/Lead see Edit; **do** assign Lead/User/Viewer when the scenario checks a specific project as those logins.
  - A user with `'User'` TestTrack Role may only have project User roles `'Viewer'`, `'QA'`, or `'Lead'` — never project `'Administrator'`.
  - Project User role `'Administrator'` is allowed only for a user with `'Administrator'` TestTrack Role.
  - On `'Change Role'` / `'Assign Project To User'` dialogs, closed User Role options must match that constraint (for a `'User'` TestTrack Role assignee: cover `'Viewer'`, `'QA'`, `'Lead'` only — do not offer or select `'Administrator'`).
- **Login-capable users (autotest stand):** tests **cannot** create active users that can log in. Do **not** seed users and then `Log in as` them. Use stand/config personas: `Log in as Admin`, `Log in as Manager`, `Log in as User`, `Log in as Viewer`, `Log in as Lead`. Source TestTrack Role `'QA'` → `Log in as User`.
- **`'Edit Project'` dialog — `'Bug Tracker'`:** disabled for now. Assert `'Bug Tracker' textfield on the 'Edit Project' dialog is disabled.` Do **not** fill it on Save scenarios; do **not** assert it is not readonly.
- **Table row scoping:** for row actions and cell checks on tables (`'Users table'`, `'User projects' table`, and similar), do **not** use `button with '{name}' name`. Scope by cell value:
  - `Click the 'View' button on the 'Users table' where 'User name' cell has '{userName}' value`
  - `Click the 'Change Role' button on the 'User projects' table where 'Project name' cell has '{projectName}' value`
  - `Check 'Change Role' button on the 'User projects' table where 'Project name' cell has '{projectName}' value`
  - `'Change Role' button on the 'User projects' table where 'Project name' cell has '{projectName}' value is displayed`
  - `'User role' cell on the 'User projects' table where 'Project name' cell has '{projectName}' value has '{userRole}' value`
  - `User role '{userRole}' is not displayed on the 'User projects' table where 'Project name' cell has '{projectName}' value`
  - On `'User projects' table` there is **one** `'User role'` cell per row — never `All cells in 'User role' column…`.
- **Do not seed unused data.** Create only TestTrack values the scenario actually uses in steps or expected results — every created user/entity must appear in at least one expected check (listed, not listed, column value, relative order, pagination row count, and similar). Do not create more users/templates than those checks need. If the scenario **creates** the TestTrack entity (invitation, Add, Save), do not also create it in preconditions (illustration: an invitation case — do not pre-create the invited TestTrack user). Column-presence-only cases (e.g. grid shows four columns) do **not** require seeding rows.
- Drop redundant “filters are already applied” when a later step applies them.
- Login / session personas: `Admin`, `Manager`, `User`, `Viewer`, `Lead` — predefined TestTrack Role logins with stand/config credentials. Source `'QA'` (as TestTrack Role) → `User`. These are login personas, not `'TestTrack Role'` dropdown values and not project User roles.
- **`'TestTrack Role'` dropdown** (Add User, Edit User, and any similar dialog): accepts only `'Administrator'` and `'User'`. Never emit `'Viewer'`, `'Manager'`, `'QA'`, or `'Lead'` for this control. If the source uses QA as a TestTrack Role to create/select in that dropdown, use `'User'`. Login as predefined Viewer/Manager/Lead accounts still uses `Log in as Viewer` / `Log in as Manager` / `Log in as Lead`.

## Known values in checks

Every expected result that checks **TestTrack-controlled** data must use **concrete values or states known before the assertion** (created in preconditions or produced by an earlier step). Do not assert anonymous sets.

- Invalid: `All created users are listed on the 'Users' table.` when no named users were created.
- Valid: create `'List Ann' name and 'list.ann@example.com' email; …` in preconditions, then assert those same names/emails are listed (the phrase `All created users are listed` is allowed only as a shorthand for **those** named rows).
- **Assert only what will be checked.** Prefer named listed / not-listed phrases. Do **not** write descriptive summary prose that is not an automatable check, e.g. `Only users with 'Inactive' status are displayed on the 'Users' table.` or `There are several rows on the 'Users' table.` Named rows are enough: `Users with 'Show Inactive Ann' name and 'show.inactive.ann@example.com' email; … are listed on the 'Users' table. User with 'Show Active Deb' name and 'show.active.deb@example.com' email is not listed on the 'Users' table.`
- **Exception — `[FROM_SYSTEM: …]`:** values resolved from the system or asked of the user stay as the same flag in expected results. Do not invent `invite.ann@example.com` for those checks.
- **Exception — runtime-resolved flags:** `[CURRENT_DATE]`, `[CURRENT_DATETIME]`, `[WEEKDAY]`, `[AUTO_NUMBER]` stay as the same flag in expected results; autotest skill resolves them before assert.

## Field states, validation, and blocked modules

Use **required** (never “mandatory”) for field obligation.

Never write `Form submission is blocked` or `the module is blocked`. That means **data cannot be saved and/or changed**. Normalize to the **actual** control states (confirm on live UI when possible):

- **Cannot save:** the submit control that should exist (`'Add'` / `'Save'`) is **not displayed** or **disabled**.
- **Cannot change:** editable fields are **disabled** or **readonly**.
- **Vice versa (can save / can change):** that submit control **is displayed** and **enabled**; fields are **enabled** / **not readonly**.

Never write `can be changed`. Use `'…' is not readonly` (e.g. `'TestTrack Role' dropdown on the 'Add User' dialog is not readonly.`).

Avoid generic expected-result prose such as `System shows fields ...`, `System validates the fields ...`, `System removes the user ...`, or `System accepts the name without error.` Rewrite them into **atomic UI assertions** on controls and states, e.g. `'Name' textfield ... is displayed.`, `'Email' textfield ... is empty.`, `'User tag' label ... is not displayed.`, `'Add' button ... is enabled/disabled.`

For field-validation scenarios (`Required`, specific error text, or “accepted without error”), the step must first **interact with the field and then lose focus**. `Leave the field empty` by itself is not enough. Normalize with the phrase **`and lose focus`** (never “click the 'Name' textfield” / another field to blur — Tab or a later helper implements that). Clicking the same field again does **not** count as lose focus. Lose focus is needed for validation checks, not before ordinary button clicks.

For “accepted without error” checks, do **not** use that prose. After lose focus, assert the checked module's real save-state surface, usually the relevant submit/add button (`'Add'`, `'Save'`, `'Edit'`, and similar) is enabled, and no validation message is displayed if the UI exposes one.

Be as specific as possible (name the button and each field). Ask the user if live UI and source still disagree. If the source says vague prose such as “relevant fields can be edited” and Internal vs External (or other variants) change which fields are readonly, **ask in chat which variant(s) to cover and which fields to assert** — do not invent a single ambiguous expected result.

On `'Add User'` / `'Add Users'` dialog, `'Email'`, `'Name'`, and `'TestTrack Role'` are **all required**. `'Name'` is **disabled** and **empty** only for **Internal** users (Identity Server prefills). For **External**, `'Name'` is enabled and required. Live Internal empty Email: `'Add' button` is **disabled**; `'Name'` stays disabled/empty; `'Email'` stays enabled. Do not click a disabled `'Add'`. Keep any source validation-message text in expected results (you may **add** `'Add' is disabled`, never drop the message).

- `'Email' textfield on the 'Add User' dialog is required.`
- `'Name' textfield on the 'Add User' dialog is disabled.`
- `'Name' textfield on the 'Add User' dialog is empty.`
- `'TestTrack Role' dropdown on the 'Add User' dialog is required.`
- `'TestTrack Role' dropdown on the 'Add User' dialog is not readonly.`
- `'Add' button on the 'Add User' dialog is disabled.`
- `'Validation Message' label on the 'Add User' dialog has '{source message}' value.`

## Fill every other field

Use on create/edit dialogs and pages (`'Add User'`, `'Edit User'`, `'Add Project'`, `'Edit Project'`, `'Add Field'`, and similar) **only** when the scenario is about **submit / save / cancel / persistence** — not when it only checks **field validation**.

Use the map + live UI for the full enabled **data** field set (textfields, dropdowns, and similar). Skip disabled/readonly fields (e.g. `'Name'` on Internal `'Add User' dialog`). Skip action buttons (`'Add'`, `'Cancel'`, `'Close'`). Leave checkboxes at default unless the source mentions them.

- **Field validation only** (required, format, validation-message text, accepted without error): do **not** fill the other dialog fields. Set only what the case needs to reach the field under test (e.g. `'Type'` = `'External'` so `'Name'` is editable). Then interact with that field and **lose focus**. Do not set Email/Name/Role “for completeness.”
- **Isolate one field’s effect on submit** (`'Add'` / `'Save'` enabled or disabled): fill **all other enabled data fields** first, then leave the field under test empty/invalid. Illustration: Internal `'Add User' dialog` — fill `'Type'` and `'TestTrack Role'`; leave `'Email'` empty; then assert `'Add' button` is disabled. Do **not** use this rule for field-validation-message scenarios.
- **Discard / Cancel / Close** a create or edit dialog: fill **all enabled data fields** first (including `[FROM_SYSTEM: …]` where Identity Server / Internal values are needed), then click `'Cancel'` (or `'Close'` / `'No'`). Cancel on an empty or Type-only form does not prove entered data is discarded and does not risk an accidental create. Illustration: Internal `'Add User' dialog` — `'Type'`, `[FROM_SYSTEM: Identity Server email]` in `'Email'`, and `'TestTrack Role'` filled, then `'Cancel'`.
- **Successful create / Add / Save when the source only names specific fields:** set **only** the fields the source mentions (e.g. “fill the mandatory Project Title” → only `'Project Name'`). Do **not** pad with optional Description / Bug Tracker / Official Site (or other enabled fields) unless the source or a fill-every-other-field rule above requires them.
- **Assert whether changes were saved.** Closing the dialog and showing the parent page is **not** enough. After Cancel/Close/No, also check that the data was **not** persisted (create: the user/entity is **not** listed on the grid, including the tab where a successful save would appear, e.g. `'Invited'`; edit: the textfield/dropdown still has the old value). After Add/Save, check that it **was** persisted (row on the grid, updated field value, and similar) when the source is about a successful save. Use the same surfaces the action would have changed.
- **Edit vs create trap:** after editing an existing user/entity, assert the **new** values are present **and** the **old** values that were changed are **not** present (same grid/details). Otherwise a create-with-new-data bug can look like a successful edit.

For intermediate-list flows (like multiple-user invite), avoid summary prose. Prefer atomic checks such as:
- after add-to-list: `'Name' textfield ... is empty. 'Email' textfield ... is empty. 'User tag' label ... is displayed.`
- after remove-from-list: `'User tag' label ... is not displayed.`
- after unchecking the multiple-users mode: `'User tag' label on the 'Add User' dialog is not displayed.`
- after successful submit: `'Success notification message' is displayed. User with '{name}' name is displayed on the 'Users' table.` (or the concrete grid form the case uses)
- after cancel: `'Add users' dialog is not displayed. User with '{name}' name is not displayed on the 'Users' table.`

Identity Server is an **external** resource and is never affected by TestTrack creates/invites. Do not say invited users are created in Identity Server.

When a scenario checks **Identity Server** names/emails/suggestions, select `'Internal'` in `'Type'` first. When a scenario checks editable `'Name'` field behavior, select `'External'` in `'Type'` first because `'Name'` is disabled for internal users.

If a scenario contains **incompatible conditions** (not only this Internal/External example, but any conflicting setup, control state, data expectation, or flow that cannot all be true at once), **pause normalization and ask the user to clarify the scenario in chat**. Do not force an invalid normalization, and do not require the user to go fix the source outside the current chat. Treat clarification-in-chat as the default project-wide approach.

Identity Server / Internal / other unresolved fill values use `[FROM_SYSTEM: …]`.

## Live UI during normalization

Use Playwright MCP whenever data, control, or module state is **unknown or uncertain** — not only after gates 1–3 are exhausted. Do **not** invent expected results (messages, disabled fields, selection, persistence) without checking.

When live UI is required: use Playwright MCP and the **existing** project login/navigation implementation (`LoginPage.logIn`, `config.properties` / `TestUsers`, and any other page methods in `ui/`) — do **not** invent a parallel SSO click-path. Prefer **live UI** when map vs page object conflict; write/reuse run-scoped snapshots under `*.snapshots/` (see **Run-scoped UI snapshots**); still only **propose** map fixes until approved. Do **not** treat pre-existing project-root yml as authority.

Do **not** open Login, Projects, Users List, `'Project Details'`, or other **fully mapped** pages merely to re-list names or navigation already proven in `ui-map.json` / `ui/`. **Do** open those (or any) pages when the skill needs to verify a **state or behavior** it does not already know, or when any needed module/control on that page is unmapped and not locator-proven (Gate 4 / **Unknown map chrome**).

If discovery still fails after a genuine live check → **Blocked scenario** (not silent invention).

## Unmappable steps (email, external systems, multi-browser session)

Some source checks cannot become UI autotests. **Do not map or invent UI controls** for phrases that are vague or inherently unmappable, including:

- invitation notification emails and their content (login URL, credentials text)
- opening or clicking links inside received emails
- external login screens reached from email links
- observing another user's live session / forced logout after a role change (needs a separate browser and credentials the suite cannot log in as)
- re-login as that affected user to verify project permissions after forced logout for the same reason

**Always normalize the rest of the scenario.** Even when a scenario is marked `not_automatable` for one or more checks:

1. Write full **known** preconditions (created data, login, open page, opener clicks, role change / save, and similar) in canonical phrases.
2. Normalize every step/expected that **can** be mapped to templates.
3. Leave **as source prose only** the specific action/expected phrases that are vague or cannot be mapped — not the whole scenario.
4. Add `ambiguities[]` `{ code: "not_automatable", evidence }` for those unmappable phrases.
5. **Summary flag (project-wide):** when the scenario has **any** `not_automatable` phrase (one or more steps), prefix JSON `intent` (and CSV `Summary` if CSV emit is re-enabled) with **`[not_automatable] `** (literal flag + space), then the normalized one-sentence summary. Illustration: `[not_automatable] Verify that the user can see a preview of the selected prefix format or sequence.` Do **not** add the flag to `title`, chat scenario headings, or automatable-only scenarios.

Do **not** skip normalization and dump the entire case as raw source just because one check is not automatable.

## Plain text fields

TestTrack Summary, Preconditions, Steps, and Expected results do not accept tables. JSON `intent`, `preconditions[].text`, `steps[].action.raw`, and `steps[].expected.outcome` (and the matching CSV columns when CSV emit is re-enabled) must be **plain text**:

- No markdown or HTML tables, no `| col |` rows, no tab-separated grids.
- **Allowed:** numbered lists (`1. …`), bullet sublists (`- …`) under an intro line, and newlines inside a field as list separators.
- Encode multi-entity creates and similar multi-checks as intro + bullet sublist (see **Entity / value sublists** and **Expected formatting**), not as semicolon-run sentences and not as tables.
## Map policy (propose and continue)

Missing page/module/control/nav (or conflict resolved from live UI / repo):

1. Emit phrases using the proposed Title Case name (no pattern suffix) — **continue** normalizing; do not wait for map apply mid-run.
2. Add `ambiguities[]` `{ code: "ui_map_missing", proposed, evidence }`. For UI pages/modules/controls, `evidence` **must** cite Gate 4 (this-launch snapshot path) and/or a concrete `ui/` locator/method path. Evidence that cites only [examples.md](examples.md), [phrase-templates.md](phrase-templates.md), skill prose, or prior reports is **invalid** — run Gate 4 first. OpenAPI may appear in evidence only for API-related gaps, not as sole proof of UI chrome.
3. List each proposed `ui-map.json` change in the **approval report** (checkbox + comments) and briefly in chat.
4. Leave `ui-map.json` **unchanged** until the user approves those map items (report + explicit apply).
5. On conflict between map and live UI: prefer **live UI** for phrases; still ask before applying the map patch.

## Titles

- JSON `title` and chat scenario headings: the **renamed** title from **Rename before normalize** (keep existing `Tn_` when present).
- `source.originalTitle`: MCP title exactly (unchanged).
- CSV `Title` (when CSV emit is re-enabled): renamed title with leading `T\d+_` stripped. Never invent prefixes. Never put `Tn_` on Folder / folder path / `folderName`.

## Output

- **Approval MD (before JSON):** [report-template.md](report-template.md) under `reports/<ddMMyyyy>/`. Required for default normalize; stop for review.
- **After approve — JSON:** [schema.json](schema.json) at `reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.json` (same stem as the approval MD). Each scenario `source` **must** include `projectId`, `scopeId`, `testCaseId`, and `originalTitle` (plus the existing folder/type/priority/status/references fields). Only scenarios still checked in the report. Do **not** write under `.ai/normalized/`.
- **After approve — CSV:** [csv-format.md](csv-format.md) — **DISABLED** (do not emit). When re-enabled: same stem `.csv` beside the JSON.
- **Chat-only / approval report body:** follow [examples.md](examples.md) layout — **renamed** `title` as the scenario heading; then **`Preconditions`** (no colon) with `1.` / `2.` … lines and bullet sublists for multi-entity creates; then **`Steps / Expected`** with `1.` / `2.` … action lines and **`Expected:`** on the **next line**, then numbered checks `1.` / `2.` … (bullet sublists for similar checks). Do **not** add Summary, case metadata, `[n]` step markers, or `→` arrows in chat. Same plain-text phrases as JSON/CSV (no tables). Still write the approval MD unless the user forbade all files.
- **Names-only:** list each case as `originalTitle` → `newTitle` (and `testCaseId` when helpful). No phrase bodies, no JSON/CSV/MD.

## References

- [ui-map.json](ui-map.json)
- [phrase-templates.md](phrase-templates.md)
- [openapi-notes.md](openapi-notes.md)
- [schema.json](schema.json)
- [csv-format.md](csv-format.md) — layout kept; emit DISABLED
- [examples.md](examples.md)
- [report-template.md](report-template.md)
