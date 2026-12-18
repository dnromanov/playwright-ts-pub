# Phrase templates

Canonical forms for normalized Preconditions, Steps, and Expected results.

**Scope:** every template and note in this file is project-wide. Named dialogs, pages, and cases are illustrations. Apply the same forms on every folder, page, and dialog.

`{controlName}` and `{pageName}` are map `name` values (no pattern word), always quoted. The pattern appears once after the quoted name (`link`, `button`, `page`, …).

Slots: `pageName`, `moduleName`, `controlName`, `name`, `value`, `columnName`, `tableName`, `role`, `qualifier`, `status`, `submitName`, `labelName`, `count`.

## Data setup

Plain text only. Never use markdown/HTML tables (`| … |`) in Summary, Preconditions, Steps, or Expected results.

**Entity create lists (project-wide):** when a precondition (or expected) creates or lists **several** named entities, keep a short intro line, then each entity on its own **bullet** (`- `) indented under that line. Do **not** pack multiple entities into one semicolon-separated sentence.

Created External / TestTrack-seeded users **always** include TestTrack Role (`'Administrator'` or `'User'`):

```text
Via TestTrack API: Users with the following parameters are created:
- '{userName}' name, '{email}' email and '{testTrackRole}' TestTrack Role
- '{userName}' name, '{email}' email and '{testTrackRole}' TestTrack Role
```

```text
Via TestTrack API: Users with the following parameters are created:
- '{userName}' name, '{email}' email, '{testTrackRole}' TestTrack Role and '{status}' status
- '{userName}' name, '{email}' email, '{testTrackRole}' TestTrack Role and '{status}' status
```

```text
Via TestTrack API: Users with the following parameters are created:
- '{userName}' name, '{email}' email and '{testTrackRole}' TestTrack Role assigned to '{projectName}' project with '{userRole}' user role
- '{userName}' name, '{email}' email and '{testTrackRole}' TestTrack Role assigned to '{projectName}' project with '{userRole}' user role
```

- User with '{userName}' name, '{email}' email and '{testTrackRole}' TestTrack Role is created

Templates (and other reusable entities) use the same **strict named** rule — list every name; never a bare count:

```text
Templates with the following parameters are created in this order:
- '{templateName}' name
- '{templateName}' name
- '{templateName}' name
```

- Template with '{templateName}' name is created
- Template with 'base case' name is present in the system

**Create-order list:** when the scenario later asserts `'Date of creation'` sort, the **bullet order** **is** the create sequence (first named = oldest, last named = newest).

**TestTrack Role** (system-wide): controls Administration tabs and Projects page permissions. Creatable in Add/Edit User dropdown: `'Administrator'` | `'User'` only. Predefined login personas on stand/config also include `'Viewer'`, `'Manager'`, `'Lead'`. Source TestTrack Role `'QA'` → `'User'` / `Log in as User`.

**Projects list visibility:** `Admin` sees all projects. `Lead`, `User`, and `Viewer` see only assigned projects — assign them before row-action or `'Project Details'` checks as those logins. Assignment does not grant Projects-page Edit permission.

**User role** (per project): `'Viewer'` | `'QA'` | `'Lead'` | `'Administrator'`. Controls rights **inside** a project only.

- User is assigned to '{projectName}' project with 'QA' user role
- Viewer is assigned to '{projectName}' project with 'Viewer' user role

- `'User'` TestTrack Role → project User roles `'Viewer'`, `'QA'`, `'Lead'` only (never project `'Administrator'`).
- Project `'Administrator'` User role → only for `'Administrator'` TestTrack Role.

**`[FROM_SYSTEM: …]`:** any value later resolved from the system or asked of the user. Distinct description per variable; reuse the same flag in steps and expected results. Do not invent sample values for these. Do **not** use for predictable run-time values — use `[CURRENT_DATE]`, `[CURRENT_DATETIME]`, `[WEEKDAY]`, `[AUTO_NUMBER]` instead (autotest skill resolves them before assert).

**`[CURRENT_DATE:<format>]` / runtime-resolved flags:** predictable values fixed at run time, resolved by autotest skill (not user lookup). Always include the **format suffix** when the UI shows a formatted string. Derive format from map notes or **this normalize launch’s** run-scoped snapshot first — do **not** read pre-existing project-root / `.playwright-mcp` yml. If this launch already captured e.g. `Date of creation: 28 Aug 2026`, reuse that format; otherwise live UI once per launch. Reuse the same flagged token in steps and expected results.

- `'Date of Creation' label on the 'Project overview' has '[CURRENT_DATE:d MMM yyyy]' value.`
- `'Date of creation' cell on the 'Projects table' where 'Project name' cell has '{projectName}' value has '[CURRENT_DATE:d MMM yyyy]' value.`

**TestTrack API preconditions:** when seed data is created via TestTrack API, **every** API precondition phrase starts with **`Via TestTrack API:`**. UI-only creates (Add Project dialog, invite) do not use this prefix.

- Via TestTrack API: project with '{projectName}' name, '{description}' description and 'Active' status is created
- Via TestTrack API: Users with the following parameters are created: '{userName}' name, '{email}' email and '{testTrackRole}' TestTrack Role assigned to '{projectName}' project with '{userRole}' user role
- Via TestTrack API: project with '{projectName}' name … is created; test scope '{testScopeName}' is created in the project; folder '{folderName}' is created in the test scope; test case '{testCaseName}' is created in the folder with 'base case' template; release '{releaseName}' is created in the project including test scope '{testScopeName}'; test run '{testRunName}' is created in release '{releaseName}' including test case '{testCaseName}'

**External URLs:** when link content is not checkable, assert the opened URL:

- URL '{url}' is opened.

**Context header tabs (project-wide):** read MCP **title**, **summary**, and **preconditions** before choosing tab navigation.

- **Overview-anchored** (summary *on the Project Overview page*, preconditions *User is on the Project Overview page*): return to `'Project Details'` before **each** header-tab click after the first leaves overview — `Open the 'Project Details' page by URL for project '{projectName}'. Click the 'Header Tab' link …`
- **Section-navigation** (no overview anchor): click the next tab on the current project-context page without a return hop.
- `'Releases & Results'`, `'Test storage'`, and `'Settings'` are not available from `'Projects'`, `'Users List'`, or `'Test Case Templates'`.

**Merge auxiliary steps (project-wide):** drop or combine **setup / navigation / return hops** the **source scenario did not assert** when they exist only to reach the next mapped action. Prefer one step with chained phrases separated by `. ` (period + space). Illustrations:

- Return hop merged with check: `Open the 'Project Details' page by URL for project '{projectName}'. Click the 'Bug Tracker' link on the 'Project overview' module.` — not a separate open-only step whose expected result is only `'Project Details' page is opened.`
- Skipped walk: source starts on `'Users List'` and only checks a dialog — omit Administration click-path steps the source skipped.
- Overview-anchored tabs: `Open the 'Project Details' page by URL for project '{projectName}'. Click the 'Header Tab' link with 'Settings' name on the 'Page header'.` — when title/summary anchor on Project Overview.
- Keep every **source** check as its own expected result; merging applies to **auxiliary** actions only, never to absorbing a source assertion.

- Open the 'Project Details' page by URL for project '{projectName}'

- Internal user with '[FROM_SYSTEM: Internal user name]' name, '[FROM_SYSTEM: Internal user email]' email and '[FROM_SYSTEM: Internal user TestTrack Role]' TestTrack Role is present in the system
- Set a value, e.g. '[FROM_SYSTEM: Identity Server email]', in 'Email' textfield on the 'Add User' dialog

**Login-capable users:** do **not** create users to `Log in as` them. Use `Log in as Admin` / `Manager` / `User` / `Viewer` / `Lead`.

**`[RANDOM_POSTFIX]` (UI create, unique names):** when the scenario itself creates a project / user / template and the name (or other unique required field) cannot be reused across runs, embed the literal token in a stable base name:

- Set a value, e.g. 'Create New Proj Admin_[RANDOM_POSTFIX]', in 'Project Name' textfield on the 'Add Project' dialog
- Project with 'Create New Proj Admin_[RANDOM_POSTFIX]' name is listed on the 'Projects' table.
- 'Projects table' with 'Active' name has 'Create New Proj Admin_[RANDOM_POSTFIX]' value in 'Project name' column

Repeat the exact same `'…_[RANDOM_POSTFIX]'` string in fills and asserts. Do not use `[FROM_SYSTEM: …]` for this.

**`[RANDOM_POSTFIX]` for releases and test scopes:** no delete API — embed `[RANDOM_POSTFIX]` in every release / test scope name created via API or UI (illustration: `'T3CNETS_Release One_[RANDOM_POSTFIX]'`, `'T3CNETS_Scope One_[RANDOM_POSTFIX]'`), or put `[RANDOM_POSTFIX]` on the project name for that run. Repeat the same flagged token in seeds, fills, and asserts.

**Minimal API seed chain:** seed only what the scenario asserts. Release may use an empty scope. Folder → case → run only when those levels are checked; do not seed folder/case for “scope exists” or “release exists” alone.

**Form field presence:** when the source verifies all fields on a form, check **every** mapped control — required **and optional** — with `is displayed`; add `is optional` for optional fields (illustration: `'Start date' combobox on the 'Add Release' dialog is displayed. 'Start date' combobox on the 'Add Release' dialog is optional.`).

**Seeded projects always include status (and required fields):** every precondition project seed must state `'Active'` or `'Archived'` status and the required identity fields (`name`; include `description` when the scenario uses it). Prefer:

- Projects with the following parameters are created: '{projectName}' name, '{description}' description and 'Active' status; '{projectName}' name, '{description}' description and 'Archived' status
- Project with '{projectName}' name, '{description}' description and 'Active' status is created
- Project with '{projectName}' name, '{description}' description and 'Archived' status is created

(API seeds use **`Via TestTrack API:`** prefix — see **TestTrack API preconditions** above.)

**Projects table Expand / Collapse:** `'Active'` is expanded by default (`'Collapse'` visible). `'Archived'` is collapsed by default (`'Expand'` visible). The buttons replace each other after click. Before any check or action on `'Projects table' with 'Archived' name`, expand first: `Click the 'Expand' button on the 'Projects table' with 'Archived' name`. Do **not** Expand again in Steps if Preconditions (or an earlier step) already expanded that table and nothing collapsed it or navigated away.

Do **not** create TestTrack users to populate Identity Server. Do **not** create a TestTrack entity in preconditions if a later step creates it (invitation, Add, Save).

**Do not seed unused data.** Create only users/entities that steps or expected results actually check. Do not create more users than those checks need. Column-presence-only checks do not require seeded rows.

Search/filter cases: create the matching rows and any non-matching distractors that expected results will assert (listed / not listed / column `contain`). List each user with name, email, and TestTrack Role (and status when filtering by status), separated by `; `.

**Filter before list/table/dropdown asserts (project-wide):** when Expected asserts named seeded rows/options on a table, list, or searchable dropdown, and Search/filter exists for that surface, add a Search/filter step **before** the listing/order assert so pagination does not hide them. Use a unique shared subsequence of the seeded names (scenario prefix, e.g. `'T7DSBNA'`). Same for projects, templates, and other grids. Skip only when no Search/filter is available or an equivalent filter is already in place.

Strict reusable names: every **precondition-seeded** project / user / template must have a concrete stable name (tests reuse data; no delete API). Never `At least N … are created` without naming each entity.

**Scenario-scoped prefix:** `{TnWordInitials}_{Readable name}` — e.g. `T1APOPFPL_Access Proj` from `T1_Access Project Overview Page from Projects List`. Use the full prefixed string in every create and assert.

**Richer counter/list seeds:** seed 2–3 named entities (or 1 Lead + 2 QA + 3 Viewer) when checking stats or team groups — avoid trivial `'1'` / `'0'` unless the source requires it.

**API create (default):** create scopes/folders/cases/releases/runs; do not copy unless the source requires it. API preconditions before `Log in as …`.

## Fill every other field

- **Field validation only** (required / format / validation message): do **not** fill other dialog fields. Only set what is needed to reach the field (e.g. `'Type'`). Interact with the field under test and **lose focus**.
- **Isolate one field vs `'Add'` / `'Save'`** (submit enabled/disabled): fill **all other enabled data fields** first, then leave the field under test empty/invalid.
- **Cancel / Close / discard:** fill **all enabled data fields** first, then click `'Cancel'` (or `'Close'` / `'No'`). Then assert whether data was saved (grid row present/absent, textfield/dropdown value updated or still the old value). Dialog closed + parent page displayed is not enough.
- **Successful submit when source lists only some fields:** set **only** those fields (illustration: “fill mandatory Project Title / click Add” → only `'Project Name'`, then `'Add'`). Do not auto-fill optional fields.

Skip disabled/readonly fields. Skip action buttons. Leave checkboxes at default unless the source mentions them. Identity Server / Internal fill values use `[FROM_SYSTEM: …]`.

When a module/control is repeatable, prefer the `name` or `index` form in the phrase instead of the bare control/module name.

## Page

Page names are quoted, same as control and module names. The word `page` is the pattern and stays outside the quotes. `Open` is for **pages only** (direct URL later). Never `Open the '{moduleName}'`. To start on a dialog, open the parent page, then click the opener in preconditions.

**When a step redirects / navigates to a page**, emit an opened assert that matches how the page was reached:

- **No URL entity ids** (static app pages): `'{pageName}' page is opened.` plus a header/identity **value** check when that identity is meaningful, for example:
  - `'Users List' page is opened. 'Page Title' label on the 'Administration header' has 'Administration' value.`
  - `'Project Details' page is opened. 'Project Name' label on the 'Page header' has '{projectName}' value.`
  - `'Login' page is opened. 'Page Title' label on the 'Login form' has 'Log In' value.`
  - `'Sign Out' page is opened. 'Message' label on the 'Sign Out form' has 'Are you sure you want to sign out?' value.`
  - After login to Home: `'Projects' page is opened.` (do **not** add `'Page Title' … 'Projects'` — title is static).
- **Entity-scoped pages (URL carries ids):** the opened assert must **mirror the same typed ids** as the Open step (see Open templates below). Do **not** use a bare `'{pageName}' page is opened` when Open named run/release/project/scope (or similar).

**When there was no redirect and no identity rename** (still on the same page after Add/Archive/sort/menu open): prefer `'{pageName}' page is displayed.` alone — do **not** pair `page is opened` with a static `'Page Title'` check. Use a header **value** assert when the scenario edited that identity (e.g. user name saved → `'User Name' label on the 'Page header' has '{newName}' value`).

**Assert phrase order (project-wide):** always `'{controlName}' {pattern} on the '{parentModule}' [on the '{outerParent}' …] {condition}` — control, then parent module(s) inward→outward as needed, then the condition (`has … value`, `is displayed`, `is enabled`, …). Prefer `'Page Title' label on the 'Administration header' has 'Administration' value` over `'Page Title' label has 'Administration' value on the 'Administration header'`.

- Open the '{pageName}' page
- Open the '{pageName}' page by URL
- Open the '{pageName}' page by URL for project '{projectName}'
  - Illustration: project-scoped pages such as `'Project Details'` / `'Settings'` / `'Releases & Results'` when the URL needs only the project.
- Refresh the page
  - Use when already on the target page and the check needs a reload (unsaved vs saved). Do not re-Open the same page URL.
- Open the '{pageName}' page for '{scopeName}' scope with '{projectName}' project parent entity by URL
  - Test storage scope detail (illustration: `Open the 'Test storage' page for 'T13UINUTCAD_Scope_[RANDOM_POSTFIX]' scope with 'T13UINUTCAD_Case Pref Proj' project parent entity by URL`).
- Open the '{pageName}' page for '{runName}' run with '{releaseName}' release and '{projectName}' project parent entities by URL
  - Test Run detail URL `/projects/{projectId}/releases/{releaseId}/test-runs/{testRunId}` — **name each id’s type** (`run`, `release`, `project`), not generic `entity` / `parent entities` alone.
- '{pageName}' page is opened.
- '{pageName}' page for '{projectName}' project is opened.
  - Mirror a project-only Open/URL (illustration: `'Releases & Results' page for 'T1OTRP_Open Test Run Proj' project is opened`).
- '{pageName}' page for '{scopeName}' scope with '{projectName}' project parent entity is opened.
- '{pageName}' page for '{runName}' run with '{releaseName}' release and '{projectName}' project parent entities is opened.
  - Must match the Open step’s typed ids exactly.
- '{pageName}' page is displayed.
- '{moduleName}' dialog is displayed.
- '{moduleName}' dialog is closed.
- '{moduleName}' module is displayed.
- '{moduleName}' module is closed.
- '{tableName}' table is displayed.

When a module name could be read as a page (e.g. `'User details'` vs `'User Details' page`), always include `module` or `page` after the quotes.

Use **dialog** for gold-titled dialogs (`'Add User'`, `'Edit User'`, `'Add Project'`, `'Confirmation'`, and similar). **Always** put `dialog` after the quoted name in every phrase: `on the 'Add User' dialog`, `'Add User' dialog is displayed`. Never `on the 'Add User'` without `dialog`. Use `'…' is displayed` without `dialog` only for non-dialog modules (`'Tabs list'`, `'Search container'`, `'User filter'`).

## Auth

- Log in as {role}
  - After `Log in as {role}`, the suite lands on `'Projects'` (Home). Do **not** add `Navigate to` / `Open the 'Projects' page` when the source only says log in or “any page” and Home/Projects is enough (illustration: Log out menu from “any page”).
- Click the 'Log Out' button on the 'User menu'
  - Expected: `'Sign Out' page is opened. 'Message' label on the 'Sign Out form' has 'Are you sure you want to sign out?' value.` Then `Click the 'Logout' button on the 'Sign Out form'` → `'Login' page is opened. 'Page Title' label on the 'Login form' has 'Log In' value.` `'Identity Server Login'` is only after `'Log in with SSO'` on `'Login form'`, not part of the logout path.

## Click

Non-dialog modules:

- Click the '{controlName}' link with '{name}' name on the '{moduleName}'
- Click the '{controlName}' label on the '{moduleName}'
- Click the '{controlName}' button on the '{moduleName}'
- Click '{controlName}' button with '{name}' name on '{moduleName}'
  - Use for named controls that are **not** table row actions (e.g. `'User Filter'` with `'Active'` / `'Inactive'` / `'Invited'`).
- Click the '{controlName}' button on the '{tableName}' table where '{columnName}' cell has '{value}' value
  - Prefer this for table row actions (`'View'`, `'Edit'`, `'Change Role'`, `'Activate'`, `'Deactivate'`, and similar). Do **not** write `Click the 'View' button with '{userName}' name on the 'Users table'`.
- Check '{controlName}' button on the '{tableName}' table where '{columnName}' cell has '{value}' value
- Click the '{controlName}' icon on the '{moduleName}'
- Click '{controlName}' icon on '{columnName}' column header on '{tableName}' table
- Click the '{controlName}' dropdown on the '{moduleName}'
- Expand the '{controlName}' dropdown on the '{moduleName}' [on the '{parentModule}' parent module]
- Collapse the '{controlName}' dropdown on the '{moduleName}' [on the '{parentModule}' parent module]
  - Prefer **Expand** / **Collapse** over raw **Click** when opening or closing a dropdown (illustration: `'Available Templates'` on Settings). Expand and Collapse replace each other.
- Click the '{controlName}' textfield on the '{moduleName}'
- Select '{value}' value in '{controlName}' dropdown on the '{moduleName}'
- Deselect '{value}' value in '{controlName}' dropdown on the '{moduleName}' [on the '{parentModule}' parent module]
  - Use for multi-select clear / chip remove (illustration: `'Available Templates'`).
- Click the '{controlName}' checkbox on the '{moduleName}'
  - Prefer **Check** / **Uncheck** when the intent is to set checkbox state (not a raw click):
- Check the '{controlName}' checkbox on the '{moduleName}' [on the '{parentModule}' parent module]
- Uncheck the '{controlName}' checkbox on the '{moduleName}' [on the '{parentModule}' parent module]
- Expand the '{name}' treeitem on the '{controlName}' tree on the '{moduleName}' [on the '{parentModule}' parent module]
  - Expand collapsed treeitems before asserting nested values or clicking nested treeitems.
  - Per-treeitem Expand and Collapse replace each other — use Expand before acting on a collapsed parent (illustration: expand `'1 T10SAMPPR_Root Folder (3)'` on `'Folders tree'` before clicking `'1.1 T10SAMPPR_Child Folder (2)'`).
- Click the '{folderName}' treeitem on the 'Folders tree'
  - **Folder prefix (default on):** use the full visible label `{numericPrefix} {seedFolderName} ({subtreeCaseCount})`, not the bare API seed name alone. Count = cases in the folder plus all descendant folders (illustration: click `'1 T10SAMPPR_Root Folder (3)'`, not `'T10SAMPPR_Root Folder'`). Same prefixed label applies on `'Test cases tree'` folder rows. Count updates when cases are added or deleted anywhere in the subtree.
- Click the 'Add Case' button on the 'Test cases tree'
  - Opens inline `'Test case name'` textfield under the selected folder row (not a dialog).
- Set a value, e.g. '{value}', in the 'Test case name' textfield on the 'Test cases tree' and press Enter
  - Creates test case in the selected folder; prefixed name appears in `'Test cases table'`.
- Click the 'Cancel' icon on the 'Test cases tree'
  - Dismisses inline add row without saving.
- Drag the test case row where 'Test case name' cell has '{sourceCaseName}' value above the test case row where 'Test case name' cell has '{targetCaseName}' value on the 'Test cases table'
  - Reorder test cases within the selected folder on test scope detail.
- Click the 'Delete' button on the 'Test cases table' where 'Test case name' cell has '{value}' value
  - Opens `'Confirmation'` dialog. Confirm with `Click the 'Yes' button on the 'Confirmation' dialog`.

**Nested modules (project-wide):** when a module sits inside a parent module, every action and assert that addresses the child (or its controls) must include the full path. **Settings page section cards** use the project-wide phrase pattern **tile**: `on the 'Settings module' tile with '{sectionName}' name on the 'Settings general' parent module` (or `'Settings AI'`). Illustrations: `'Settings module' tile with 'Bug Tracker Configuration' name on the 'Settings general' parent module is displayed.` / `'URL' textfield on the 'Settings module' tile with 'Bug Tracker Configuration' name on the 'Settings general' parent module is disabled.` / `Check the 'Use Integration With Bug Tracker' checkbox on the 'Settings module' tile with 'Bug Tracker Configuration' name on the 'Settings general' parent module.` / `'Use Auto Prefix' checkbox on the 'Settings module' tile with 'Folder Prefix' name on the 'Settings general' parent module is checked.` Never write bare `'Bug Tracker Configuration' module` / `'Folder Prefix' module` / `'Settings' module` for those sections. Other nested modules: `on the '{child}' module on the '{parent}' parent module`.

**Phrase pattern `tile` (project-wide):** use **`tile`** after the quoted name the same way as `page`, `dialog`, `table`, `module`, `textfield`, `button`, etc. — in steps/expected anywhere in the project when the mapped UI is a tile (not only Settings). There is **no** map module named `Tile`. Illustration: `'{name}' tile is displayed.` / `'{control}' {pattern} on the '{name}' tile …`.

**Defaults:** do not change a control in Preconditions when the first step only verifies the default (e.g. `'Use Auto Prefix'` is checked by default — do not Uncheck first). Do not set a control in Steps to its default value when the step intent is to change it (illustration: do not re-enter `'T##Index##_'` in `'Rule Editor'` when that is already the default). Prefer TestTrack API in preconditions to establish `'Rule Editor'` value and `'Use Auto Prefix'` state when the scenario tests other behavior, not those controls.

**Verify vs Check:** action steps that only assert UI state use **Verify** (not Check). Check/Uncheck are for changing checkbox state. Prefer `Verify the '{controlName}' checkbox state on the '{moduleName}' …` when asserting checked/unchecked. Visibility assertions must use `is displayed` / `is not displayed` in the expected result whenever the step verifies that a control or module is visible.

**Page refresh (project-wide):** when already on a page and the check needs a reload (unsaved discard, persisted settings), use `Refresh the page` — do **not** `Open the '{pageName}' page` again for the same URL. After Open/navigate to a page, the expected result must assert that page address (`'{pageName}' page is opened` / `'{pageName}' page for '{projectName}' project is opened`, with typed ids when Open used them).

Dialogs (required `dialog` after the quoted name):

- Click the '{controlName}' button on the '{moduleName}' dialog
- Click '{controlName}' button with '{name}' name on the '{moduleName}' dialog
- Click the '{controlName}' dropdown on the '{moduleName}' dialog
- Click the '{controlName}' textfield on the '{moduleName}' dialog
- Select '{value}' value in '{controlName}' dropdown on the '{moduleName}' dialog
- Click the '{controlName}' checkbox on the '{moduleName}' dialog

## Input + submit

- Set {qualifier} value, e.g. '{value}', in '{controlName}' textfield and click '{submitName}' button on '{moduleName}'
  - qualifier examples: an exact / a partial / a
- Set {qualifier} value, e.g. '{value}', in '{controlName}' textfield on the '{moduleName}' dialog
- Set a value, e.g. '[FROM_SYSTEM: Identity Server email]', in '{controlName}' textfield on the '{moduleName}' dialog
- Set a value, e.g. '[FROM_SYSTEM: Identity Server email with Admin SSO role]', in '{controlName}' textfield on the '{moduleName}' dialog and select the suggested internal user
- Leave the '{controlName}' textfield empty on the '{moduleName}' dialog and lose focus
- Set a value, e.g. '{value}', in '{controlName}' textfield on the '{moduleName}' dialog and lose focus

For validation scenarios, the step must finish with **`and lose focus`**. Do not write a click on another field (e.g. `and click the 'Name' textfield`) to implement blur — later helpers (e.g. Tab) will do that. Do not treat `leave empty` by itself as a complete validation action. Clicking the same field again is not lose focus. Lose focus is for validation checks, not for ordinary button clicks.

## Assert

**Order:** `'{controlName}' {pattern} on the '{parentModule}' [on the '{outerParent}' …] {condition}` — never put the condition before the parent module(s). Nested section modules add `on the '{parentModule}' parent module` after the child module.

**Name equals value (project-wide):** never write `{control} with '{name}' name … has '{value}' value` when `{name}` and `{value}` are the same — the name already selects the control; repeating it as the value adds no check. Applies to treeitems, list items, tabs, filters, tagged options, and similar controls on **every** page/dialog/module.

- When **order does not matter:** `'{controlName}' with '{value}' value is displayed on the '{parentModule}' [on the '{outerParent}' parent module]`
  - Trees: `'{treeName}' treeitem with '{value}' value is displayed on the '{treeName}' tree on the '{moduleName}' [on the '{parentModule}' parent module]`
- When **order matters:** `'{controlName}' with '{index}' index has '{value}' value on the '{parentModule}' [on the '{outerParent}' parent module]` (`{index}` is 1-based among visible items after any required Expand steps)
  - Trees: `'{treeName}' treeitem with '{index}' index has '{value}' value on the '{treeName}' tree on the '{moduleName}' [on the '{parentModule}' parent module]`
- **Keep** `name` + `value` only when they **differ** (illustration: `'Project name' cell … has 'Alpha' value`; `'Page Title' label … has 'Administration' value`; `'User Filter' button with 'Active' name` is a click target, not a value check)
- **Treeitems:** when accessible name is unprefixed but visible text includes a prefix (e.g. `'Documents'` vs `'1 Documents'`), assert visible text via `with '{value}' value is displayed` or index — not `with 'Documents' name … has '1 Documents' value`

**Verify steps (action line):** `Verify the '{controlName}' {pattern} on the '{moduleName}' [on the '{parentModule}' parent module]` — expected line still uses `is displayed` / `is checked` / `has '{value}' value` / etc.

- '{controlName}' checkbox on the '{moduleName}' [on the '{parentModule}' parent module] is checked.
- '{controlName}' checkbox on the '{moduleName}' [on the '{parentModule}' parent module] is unchecked.
- Verify the '{controlName}' checkbox state on the '{moduleName}' [on the '{parentModule}' parent module]
- Verify order of treeitems on the '{controlName}' tree on the '{moduleName}' [on the '{parentModule}' parent module]
- '{treeName}' treeitem with '{value}' value is displayed on the '{treeName}' tree on the '{moduleName}' [on the '{parentModule}' parent module]
- '{treeName}' treeitem with '{index}' index has '{value}' value on the '{treeName}' tree on the '{moduleName}' [on the '{parentModule}' parent module]
- '{controlName}' with '{value}' value is displayed on the '{parentModule}' [on the '{outerParent}' parent module]
- '{controlName}' with '{index}' index has '{value}' value on the '{parentModule}' [on the '{outerParent}' parent module]
- '{controlName}' label on the '{moduleName}' has '{value}' value.
  - Prefer for header/entity identity (illustration: `'Project Name' label on the 'Page header' has 'View List Overview Admin' value.` / `'Page Title' label on the 'Administration header' has 'Administration' value.`). Prefer over `'{controlName}' label has '{value}' value on the '{moduleName}'` and over `'{controlName}' label with '{value}' name is displayed on the '{moduleName}'`.
- '{labelName}' label on the '{moduleName}' module has '{value}' value.
- '{labelName}' label on the '{moduleName}' dialog has '{value}' value.
- '{labelName}' label on the '{tableName}' table has '{value}' value.
- '{controlName}' dropdown on the '{moduleName}' has '{value}' value.
- '{controlName}' dropdown on the '{moduleName}' dialog has '{value}' value.
- '{value}' value is displayed on the '{controlName}' dropdown on the '{moduleName}' [on the '{parentModule}' parent module]
- '{value}' value is not displayed on the '{controlName}' dropdown on the '{moduleName}' [on the '{parentModule}' parent module]
  - Prefer for option lists after Expand (illustration: template names in `'Available Templates'`).
- '{value}' is marked as selected on the '{controlName}' dropdown on the '{moduleName}' [on the '{parentModule}' parent module]
- '{value}' is marked as not selected on the '{controlName}' dropdown on the '{moduleName}' [on the '{parentModule}' parent module]
- '{value}' is marked as selected on the '{controlName}' {pattern} with '{name}' name on the '{moduleName}' [on the '{parentModule}' parent module]
- '{value}' is marked as not selected on the '{controlName}' {pattern} with '{name}' name on the '{moduleName}' [on the '{parentModule}' parent module]
  - Project-wide selection/highlight state (multi-select options, chips, list items, tabs, and similar). Prefer over vague “highlighted / marked as selected” prose.
- '{value}' value on the '{controlName}' dropdown on the '{moduleName}' [on the '{parentModule}' parent module] is disabled.
- '{value}' value on the '{controlName}' dropdown on the '{moduleName}' [on the '{parentModule}' parent module] is enabled.
  - Illustration: assigned `'Available Templates'` option with `hasTestCasesInProject` is disabled (cannot Deselect; no message).
- '{controlName}' textfield on the '{moduleName}' is required.
- '{controlName}' textfield on the '{moduleName}' dialog is required.
- '{controlName}' textfield on the '{moduleName}' [on the '{parentModule}' parent module] is marked as required.
- '{controlName}' textfield on the '{moduleName}' [on the '{parentModule}' parent module] is marked as not required.
  - Use **is marked as required / not required** for field highlight / required-marker UI (illustration: invalid Jira Cloud API token after Save). Pair with control-scoped `'Validation Message' label for '{controlName}' textfield …` when the source gives message text. Keep plain `is required` for obligation without highlight.
- '{controlName}' textfield on the '{moduleName}' is disabled.
- '{controlName}' textfield on the '{moduleName}' dialog is disabled.
- '{controlName}' textfield on the '{moduleName}' is enabled.
- '{controlName}' textfield on the '{moduleName}' dialog is enabled.
- '{controlName}' textfield on the '{moduleName}' is displayed.
- '{controlName}' textfield on the '{moduleName}' dialog is displayed.
- '{controlName}' textfield on the '{moduleName}' is not displayed.
- '{controlName}' textfield on the '{moduleName}' dialog is not displayed.
- '{controlName}' textfield on the '{moduleName}' is readonly.
- '{controlName}' textfield on the '{moduleName}' dialog is readonly.
- '{controlName}' textfield on the '{moduleName}' is not readonly.
- '{controlName}' textfield on the '{moduleName}' dialog is not readonly.
- '{controlName}' textfield on the '{moduleName}' is empty.
- '{controlName}' textfield on the '{moduleName}' dialog is empty.
- '{controlName}' dropdown on the '{moduleName}' is optional.
- '{controlName}' dropdown on the '{moduleName}' dialog is optional.
- '{controlName}' dropdown on the '{moduleName}' is disabled.
- '{controlName}' dropdown on the '{moduleName}' dialog is disabled.
- '{controlName}' dropdown on the '{moduleName}' is readonly.
- '{controlName}' dropdown on the '{moduleName}' dialog is readonly.
- '{controlName}' dropdown on the '{moduleName}' is not readonly.
- '{controlName}' dropdown on the '{moduleName}' dialog is not readonly.
  - Never write `can be changed`. Use `is not readonly`.
- '{controlName}' textfield on the '{moduleName}' has '{value}' value.
- '{controlName}' textfield on the '{moduleName}' dialog has '{value}' value.
- '{controlName}' label on the '{moduleName}' is displayed.
- '{controlName}' label on the '{moduleName}' dialog is displayed.
- '{controlName}' label on the '{moduleName}' is not displayed.
- '{controlName}' label on the '{moduleName}' dialog is not displayed.
- '{controlName}' button on the '{moduleName}' is disabled.
- '{controlName}' button on the '{moduleName}' dialog is disabled.
- '{controlName}' button on the '{moduleName}' is enabled.
- '{controlName}' button on the '{moduleName}' dialog is enabled.
- '{controlName}' button on the '{moduleName}' is not displayed.
- '{controlName}' button on the '{moduleName}' dialog is not displayed.
- '{controlName}' button on the '{moduleName}' is displayed.
- '{controlName}' button on the '{moduleName}' dialog is displayed.
- '{controlName}' button on the '{tableName}' table where '{columnName}' cell has '{value}' value is displayed.
- '{controlName}' button on the '{tableName}' table where '{columnName}' cell has '{value}' value is not displayed.
- '{columnName}' cell on the '{tableName}' table where '{columnName}' cell has '{value}' value has '{value}' value.
  - Illustration: `'User role' cell on the 'User projects' table where 'Project name' cell has 'Alpha' value has 'QA' value.`
  - One cell per row for `'User role'` on `'User projects' table` — never `All cells in 'User role' column…`.
- '{columnName}' cell on the '{tableName}' table where '{rowColumnName}' cell has '{rowValue}' value contains '{value}' value.
  - Use when one cell lists several values (illustration: `'Release' cell on the 'Test scopes table' where 'Test scope name' cell has '{scopeName}' value contains '{releaseName}' value.`). Prefer over two `has '{name}' value` phrases on the same row/column.
  - Use a single `has '{fullCellValue}' value` only when the entire cell string is verified from UI data.
- User role '{userRole}' is not displayed on the '{tableName}' table where '{columnName}' cell has '{value}' value.
  - Illustration: `User role 'QA' is not displayed on the 'User projects' table where 'Project name' cell has 'Alpha' value.`
- 'Validation Message' label on the '{moduleName}' is displayed.
- 'Validation Message' label on the '{moduleName}' dialog is displayed.
- 'Validation Message' label for '{controlName}' textfield on the '{tileOrModuleName}' [tile|module|dialog] [with '{name}' name] [on the '{parentModule}' parent module] has '{message}' value.
  - Prefer control-scoped form on Settings Bug Tracker Configuration (and any multi-field form with per-field errors): `'Validation Message' label for 'Jira Cloud API Token' textfield on the 'Settings module' tile with 'Bug Tracker Configuration' name on the 'Settings general' parent module has 'The entered Jira Cloud API token is invalid.' value.` Same for `'URL'` / `'Jira Email Address'`.
- Suggested emails from Identity Server are displayed.
- There are '{count}' rows on '{tableName}' table.
  - Use only when the source (or map) asserts an exact count that will be checked (e.g. Rows Per Page). Do **not** write `There are several rows on '{tableName}' table.` Seed **at least count + 1** named entities when asserting an exact page size / row cap.
- All cells in '{columnName}' column on '{tableName}' table have '{value}' value
- All cells in '{columnName}' column on '{tableName}' table contain '{value}'
- All created users are listed on the '{tableName}' table.
  - Allowed only when preconditions named those users. Prefer naming them in expected: Users with '{userName}' name and '{email}' email; '{userName}' name and '{email}' email are listed on the '{tableName}' table.
- User with '{userName}' name and '{email}' email is listed on the '{tableName}' table.
- User with '{userName}' name and '{email}' email is not listed on the '{tableName}' table.
- Users with '{userName}' name and '{email}' email; '{userName}' name and '{email}' email are listed on the '{tableName}' table.
- User with '{userName}' name is displayed on the '{tableName}' table.
- User with '{userName}' name is not displayed on the '{tableName}' table.
- '{tableName}' table with '{name}' name has '{value}' value in '{columnName}' column
  - Prefer this for project/row presence on parameterized tables (illustration: `'Projects table' with 'Active' name has 'Alpha' value in 'Project name' column`). Prefer over “is displayed / is listed on the Projects table” when the map has a named table instance.
- '{tableName}' table with '{name}' name has '{value}' value in '{columnName}' column where '{rowColumnName}' column has '{rowValue}' value
  - Cross-column **same-row** assert (illustration: `'Releases table' with 'Active' name has 'T6MRFSS_Shared Scope_[RANDOM_POSTFIX]' value in 'Related test scope' column where 'Release name' column has 'T6MRFSS_Release Two_[RANDOM_POSTFIX]' value.`). Use instead of two unscoped `has … in '{columnName}' column` phrases when both values must be on one row.
- '{tableName}' table with '{name}' name does not have '{value}' value in '{columnName}' column
- '{tableName}' table has '{value}' value in '{columnName}' column
  - Prefer over `'{columnName}' cell on the '{tableName}' has '{value}' value` (illustration: `'Test cases table' has 'Case1_T10SAMPPR_Case Root' value in 'Test case name' column`).
- '{tableName}' table does not have '{value}' value in '{columnName}' column
- '{tableName}' table row with '{index}' index has '{value}' value in '{columnName}' column
  - Order matters on `'Test cases table'` after Expand/reorder steps (`{index}` is 1-based among visible rows).
- User with '[FROM_SYSTEM: Identity Server email]' email is listed on the '{tableName}' table.
- User with '[FROM_SYSTEM: Identity Server email]' email is not listed on the '{tableName}' table.
- 'Success notification message' is displayed.
- URL '{url}' is opened.
- Values on '{tableName}' table are sorted by '{columnName}' column in ascending alphabetical order.
- Values on '{tableName}' table are sorted by '{columnName}' column in descending alphabetical order.
- Check order of templates on 'Templates table'
- Check order of values on '{tableName}' table
- Values in the table are sorted by date of creation in descending order.
- Values in the table are sorted by date of creation in ascending order.
- Templates with '{templateName}' name; '{templateName}' name; '{templateName}' name are listed on the '{tableName}' table in that order.
  - For `'Date of creation'` sort (or default newest-first): the UI date cell is often **date-only** (same day → identical text) — do **not** check order via that column’s cell values. Use the order-of-templates / order-of-values check; prove sort with create-order names (ascending / oldest-first = create order; descending / newest-first = reverse create order). Do not assert backend timestamps or identical date strings.
- Template with '{templateName}' name is displayed at the top of the '{tableName}' table.
  - Relative “at the top” / above-others checks require additional seeded named rows in preconditions.
- There are three tabs with 'Active', 'Inactive' and 'Invited' names
- Users for page '{name}' are displayed on the '{tableName}' table.

**Do not use** (not automatable summary prose): `Only users with '{status}' status are displayed on '{tableName}' table.` / `There are several rows on '{tableName}' table.` Prefer named listed / not-listed checks instead.

## Check

Use only when the source asserts this, or when a required extra step needs it. Do not insert as a default first step to restated preconditions.

- Check user is logged in as {role} and the '{pageName}' page is opened.
- Check order of values in '{columnName}' column on '{tableName}' table
- Check values in '{columnName}' column on '{tableName}' table
- Check '{columnName}' and '{columnName}' columns on '{tableName}' table
- Check tab names on '{moduleName}'
- Values in 'Projects' column on 'Users' table match 'Project name' and 'User role' columns on 'User projects' table.

## Unmappable source (leave as-is)

When a phrase checks email delivery, email content, an external login screen, another user's session / forced logout (needs a separate browser), or re-login as that affected user for permission checks: keep **that** step description and/or expected result as source prose. Still normalize preconditions and every other mappable step. Never leave an entire scenario un-normalized because one check is `not_automatable`. Add `not_automatable` on the unmappable phrases only. Prefix JSON `intent` / CSV `Summary` (CSV emit currently DISABLED) with **`[not_automatable] `** when the scenario has any such phrase (project-wide).
