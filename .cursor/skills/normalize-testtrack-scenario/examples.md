# Examples

Phrases use map `name` values (no pattern suffix). `field` is not used in scenarios.

**Scope:** these are illustrations of the skill’s project-wide rules. Titles (`T1`, `T6`, `T10`), folders, and controls (`'Add User' dialog`, `'Users table'`) are examples only. Apply the same rule to every similar case in every section — not only the titled scenario.

## T1 — Keep original checks (Internal user invitation)

Source: Admin on Projects; (1) click Administration → Administration submenu displayed; (2) click Users → redirected to Users List; (3) observe list → all created users displayed.

Create named users first. Do not add a login/`User Name` check the source never had. Do not merge (2) and (3). Map “Administration submenu” to `'Tabs list'`; keep all three expected results. For page navigation, assert both that the page is opened and that a stable page element is displayed.

**Preconditions**
1. Users with the following parameters are created:
   - 'List Ann' name and 'list.ann@example.com' email
   - 'List Ben' name and 'list.ben@example.com' email
   - 'List Cam' name and 'list.cam@example.com' email
2. Log in as Admin
3. Open the 'Projects' page

**Steps / Expected**
1. Click the 'Header Tab' link with 'Administration' name on the 'Page header'
   **Expected:**
   1. 'Tabs list' is displayed.
2. Click the 'Users' label on the 'Tabs list'
   **Expected:**
   1. 'Users List' page is opened.
   2. 'Users table' is displayed.
3. Check values in 'Users' table
   **Expected:**
   1. Users are listed on the 'Users' table:
      - 'List Ann' name and 'list.ann@example.com' email
      - 'List Ben' name and 'list.ben@example.com' email
      - 'List Cam' name and 'list.cam@example.com' email

## Start on a dialog — page first, then opener

Source: Admin is on the User Invitation form. `'Add User'` is a dialog module, not a page.

**Preconditions**
1. Log in as Admin
2. Open the 'Users List' page
3. Click the 'Add User' button on the 'Users table'
4. Select 'Internal' value in 'Type' dropdown on the 'Add User' dialog

## T2 — Dialog phrasing

**Steps / Expected**
1. Click the 'Add User' button on the 'Users table'  
   **Expected:** 'Add User' dialog is displayed.

## T3 — Add User field states (required, not mandatory)

**Preconditions**
1. Log in as Admin
2. Open the 'Users List' page
3. Click the 'Add User' button on the 'Users table'
4. Select 'Internal' value in 'Type' dropdown on the 'Add User' dialog

**Steps / Expected**
1. Check 'Email' textfield on the 'Add User' dialog  
   **Expected:** 'Email' textfield on the 'Add User' dialog is required.
2. Check 'Name' textfield on the 'Add User' dialog  
   **Expected:** 'Name' textfield on the 'Add User' dialog is disabled. 'Name' textfield on the 'Add User' dialog is empty.
3. Check 'TestTrack Role' dropdown on the 'Add User' dialog  
   **Expected:** 'TestTrack Role' dropdown on the 'Add User' dialog is required.

## T6 — Empty Email validation (field validation only; do not pre-fill Email or other fields)

Field-validation cases do **not** fill Name / Role / other fields. Do not set Email in preconditions. Keep the source validation message. Use **lose focus**.

**Preconditions**
1. Log in as Admin
2. Open the 'Users List' page
3. Click the 'Add User' button on the 'Users table'
4. Select 'Internal' value in 'Type' dropdown on the 'Add User' dialog

**Steps / Expected**
1. Leave the 'Email' textfield empty on the 'Add User' dialog and lose focus  
   **Expected:** 'Validation Message' label on the 'Add User' dialog has 'Please enter correct email address.' value.

## T4 — Identity Server suggestions (`[FROM_SYSTEM: …]`, no TestTrack seed)

Identity Server is outer. Do not create TestTrack users to feed it. Mark the email with `[FROM_SYSTEM: …]`.

**Preconditions**
1. Log in as Admin
2. Open the 'Users List' page
3. Click the 'Add User' button on the 'Users table'
4. Select 'Internal' value in 'Type' dropdown on the 'Add User' dialog

**Steps / Expected**
1. Set a value, e.g. '[FROM_SYSTEM: Identity Server email]', in the 'Email' textfield on the 'Add User' dialog  
   **Expected:** Suggested emails from Identity Server are displayed.

## T5 — SSO role prefill (`[FROM_SYSTEM: …]`)

`'TestTrack Role'` accepts only `'Administrator'` and `'User'`. Source Viewer → `'User'`. Prefer `is not readonly`, never `can be changed`.

**Preconditions**
1. Log in as Admin
2. Open the 'Users List' page
3. Click the 'Add User' button on the 'Users table'
4. Select 'Internal' value in 'Type' dropdown on the 'Add User' dialog

**Steps / Expected**
1. Set a value, e.g. '[FROM_SYSTEM: Identity Server email with Admin SSO role]', in the 'Email' textfield on the 'Add User' dialog and select the suggested internal user  
   **Expected:** 'TestTrack Role' dropdown on the 'Add User' dialog has 'Administrator' value.
2. Set a value, e.g. '[FROM_SYSTEM: Identity Server email without Admin SSO role]', in the 'Email' textfield on the 'Add User' dialog and select the suggested internal user  
   **Expected:** 'TestTrack Role' dropdown on the 'Add User' dialog has 'User' value. 'TestTrack Role' dropdown on the 'Add User' dialog is not readonly.

## T7 — Invitation creates the user (do not pre-create)

Do not create the invited TestTrack user in preconditions. Identity Server email is `[FROM_SYSTEM: Identity Server email]`. Leave email-content expected as source prose.

**Preconditions**
1. Log in as Admin
2. Open the 'Users List' page
3. Click the 'Add User' button on the 'Users table'
4. Select 'Internal' value in 'Type' dropdown on the 'Add User' dialog
5. Set a value, e.g. '[FROM_SYSTEM: Identity Server email]', in the 'Email' textfield on the 'Add User' dialog

**Steps / Expected**
1. Click the 'Add' button on the 'Add User' dialog  
   **Expected:** A notification email is sent to the invited user with the login URL and information about using regular credentials.
2. Click 'User Filter' button with 'Invited' name on 'User filter'  
   **Expected:** User with '[FROM_SYSTEM: Identity Server email]' email is listed on the 'Users' table.

## T8 — Partial normalization (email not automatable)

Normalize UI through `'Add'` click and keep known preconditions. Leave **only** the email steps as source prose. Identity Server email is `[FROM_SYSTEM: Identity Server email]`. Do not pre-create the invited TestTrack user.

**Preconditions**
1. Log in as Admin
2. Open the 'Users List' page
3. Click the 'Add User' button on the 'Users table'
4. Select 'Internal' value in 'Type' dropdown on the 'Add User' dialog
5. Set a value, e.g. '[FROM_SYSTEM: Identity Server email]', in the 'Email' textfield on the 'Add User' dialog
6. Click the 'Add' button on the 'Add User' dialog

**Steps / Expected**
1. Open the invitation notification email as the invited user  
   **Expected:** Email contains a login URL.
2. Click the login URL in the email  
   **Expected:** User is redirected to the system's login screen.

Steps 1–2: `not_automatable` — source prose for those phrases only; preconditions stay normalized. Summary / intent: `[not_automatable] Verify that an invitation notification email is sent to the invited user with a login URL.` (illustration — use source summary text with the flag prefix).

## T6/T7 — Session / re-login not automatable (still normalize setup)

Normalize create-user, Admin login, open `'User Details'`, change role, and `'Save'`. Leave only the separate-browser session observe / affected-user re-login / vague permission phrases as source prose.

**Preconditions (illustration for forced-logout case)**
1. Users with the following parameters are created: 'Role Logout Ann' name, 'role.logout.ann@example.com' email and 'User' TestTrack Role assigned to 'Alpha' project with 'Viewer' user role.
2. Log in as Admin
3. Open the 'User Details' page by URL
4. Click the 'Change Role' button on the 'User projects' table where 'Project name' cell has 'Alpha' value
5. Select 'QA' value in 'User Role' dropdown on the 'Change Role' dialog
6. Click the 'Save' button on the 'Change Role' dialog

**Steps / Expected**
1. Observe the affected user's session after the role is changed.  
   **Expected:** Affected user is automatically logged out of the application.

Step 1: `not_automatable` — source prose; setup above is normalized.

## Cancel / discard — fill all enabled fields, then assert data was not saved

Source may fill only `'Type'` then click `'Cancel'`. Fill **all** enabled data fields first (`[FROM_SYSTEM: Identity Server email]` in `'Email'`, `'TestTrack Role'`, and any other enabled fields). Skip disabled `'Name'`. Dialog closed + parent page displayed is **not** enough: also check that the create/edit was **not** persisted (row not on the grid, including the tab a successful save would use; or field still has the old value).

**Preconditions**
1. Log in as Admin
2. Open the 'Users List' page
3. Click the 'Add User' button on the 'Users table'
4. Select 'Internal' value in 'Type' dropdown on the 'Add User' dialog
5. Set a value, e.g. '[FROM_SYSTEM: Identity Server email]', in the 'Email' textfield on the 'Add User' dialog
6. Select 'User' value in 'TestTrack Role' dropdown on the 'Add User' dialog

**Steps / Expected**
1. Click the 'Cancel' button on the 'Add User' dialog  
   **Expected:** 'Add User' dialog is closed. 'Users List' page is displayed.
2. Click 'User Filter' button with 'Invited' name on 'User filter'  
   **Expected:** User with '[FROM_SYSTEM: Identity Server email]' email is not listed on the 'Users' table.

Edit-cancel illustration (field value not updated): after `'Cancel'` on `'Edit User' dialog`, `'Name' textfield on the 'Edit User' dialog has '{originalName}' value` (reopen the dialog if it closed) or the list still shows the old name.

## T15 — Clear Filter on User filter + data setup

Source: Admin is on Users List; apply name/email filters; click Clear filters. Open that **page** directly — no Administration click-path. `'Clear filters'` is `'Clear Filter' button` on `'User filter'`. Create only the matching users and distractor that expected results assert.

**Preconditions**
1. Users with the following parameters are created: 'FilterReset Ann' name, 'filterreset.ann@example.com' email and 'User' TestTrack Role; 'FilterReset Anna' name, 'filterreset.anna@example.com' email and 'User' TestTrack Role; 'FilterReset Anne' name, 'filterreset.anne@example.com' email and 'User' TestTrack Role; 'Jane Distractor' name, 'jane.distractor@example.com' email and 'User' TestTrack Role.
2. Log in as Admin
3. Open the 'Users List' page

**Steps / Expected**
1. Click the 'Search' icon on 'User name' column header on the 'Users' table  
   **Expected:** 'Search container' is displayed.
2. Set a partial value, e.g. 'FilterReset', in the 'Search' textfield and click the 'Search' button on the 'Search container'  
   **Expected:** All cells in 'User name' column on 'Users' table contain 'FilterReset'. User with 'Jane Distractor' name and 'jane.distractor@example.com' email is not listed on the 'Users' table.
3. Click the 'Search' icon on 'Email' column header on the 'Users' table  
   **Expected:** 'Search container' is displayed.
4. Set a partial value, e.g. 'filterreset.ann', in the 'Search' textfield and click the 'Search' button on the 'Search container'  
   **Expected:** All cells in 'User name' column on 'Users' table contain 'FilterReset' and all cells in 'Email' column on 'Users' table contain 'filterreset.ann'.
5. Click the 'Clear Filter' button on the 'User filter'  
   **Expected:** Users with 'FilterReset Ann' name and 'filterreset.ann@example.com' email; 'FilterReset Anna' name and 'filterreset.anna@example.com' email; 'FilterReset Anne' name and 'filterreset.anne@example.com' email; 'Jane Distractor' name and 'jane.distractor@example.com' email are listed on the 'Users' table. Values on 'Users' table are sorted by 'User name' column in ascending alphabetical order. 'Rows Per Page' dropdown on the 'Paginator' has '20' value.

## T8 — User filter has three status tabs

Source may say only Active and Inactive. Map/UI has Invited too. Emit all three. Create only users that expected results assert (listed on the clicked tab and not-listed distractors). Do not pad with unchecked users. Prefer named listed / not-listed checks — not `Only users with '{status}'…` or `There are several rows…`.

**Preconditions**
1. Users with the following parameters are created: 'Active Ann' name, 'active.ann@example.com' email, 'User' TestTrack Role and 'Active' status; 'Inactive Dan' name, 'inactive.dan@example.com' email, 'User' TestTrack Role and 'Inactive' status; 'Invited Gus' name, 'invited.gus@example.com' email, 'User' TestTrack Role and 'Invited' status.
2. Log in as Admin
3. Open the 'Users List' page

**Steps / Expected**
1. Check tab names on 'User filter'  
   **Expected:** There are three tabs with 'Active', 'Inactive' and 'Invited' names
2. Click 'User Filter' button with 'Active' name on 'User filter'  
   **Expected:** User with 'Active Ann' name and 'active.ann@example.com' email is listed on the 'Users' table. User with 'Inactive Dan' name and 'inactive.dan@example.com' email is not listed on the 'Users' table. User with 'Invited Gus' name and 'invited.gus@example.com' email is not listed on the 'Users' table.
3. Click 'User Filter' button with 'Inactive' name on 'User filter'  
   **Expected:** User with 'Inactive Dan' name and 'inactive.dan@example.com' email is listed on the 'Users' table. User with 'Active Ann' name and 'active.ann@example.com' email is not listed on the 'Users' table. User with 'Invited Gus' name and 'invited.gus@example.com' email is not listed on the 'Users' table.
4. Click 'User Filter' button with 'Invited' name on 'User filter'  
   **Expected:** User with 'Invited Gus' name and 'invited.gus@example.com' email is listed on the 'Users' table. User with 'Active Ann' name and 'active.ann@example.com' email is not listed on the 'Users' table. User with 'Inactive Dan' name and 'inactive.dan@example.com' email is not listed on the 'Users' table.

## T10 — Sort covers both directions

Source may say only “sort”. Click `'Sort' icon` twice.

1. Click 'Sort' icon on 'TestTrack role' column header on 'Users' table  
   **Expected:** Values on 'Users' table are sorted by 'TestTrack role' column in ascending alphabetical order.
2. Click 'Sort' icon on 'TestTrack role' column header on 'Users' table  
   **Expected:** Values on 'Users' table are sorted by 'TestTrack role' column in descending alphabetical order.

## Default list / order assert — filter first so rows are on the current page

Source: open Users List and assert three seeded users appear (or appear in order). Reused seeds may not be on page 1. Before the listing/order Expected, Search with the scenario-scoped unique subsequence (here `'T7DSBNA'`). Same pattern for Projects / Templates / other searchable grids and searchable dropdowns.

**Preconditions**
1. Via TestTrack API: Users with the following parameters are created: 'T7DSBNA_Alice Sort' name, 't7dsbna.alice@example.com' email and 'User' TestTrack Role; 'T7DSBNA_Carol Sort' name, 't7dsbna.carol@example.com' email and 'User' TestTrack Role; 'T7DSBNA_Bob Sort' name, 't7dsbna.bob@example.com' email and 'User' TestTrack Role.
2. Log in as Admin
3. Open the 'Users List' page

**Steps / Expected**
1. Click the 'Search' icon on 'User name' column header on the 'Users' table. Set a partial value, e.g. 'T7DSBNA', in the 'Search' textfield and click the 'Search' button on the 'Search container'  
   **Expected:** All cells in 'User name' column on 'Users' table contain 'T7DSBNA'.
2. Check order of values in 'User name' column on 'Users' table  
   **Expected:** Values on 'Users' table are sorted by 'User name' column in ascending alphabetical order. Users with 'T7DSBNA_Alice Sort' name and 't7dsbna.alice@example.com' email; 'T7DSBNA_Bob Sort' name and 't7dsbna.bob@example.com' email; 'T7DSBNA_Carol Sort' name and 't7dsbna.carol@example.com' email are listed on the 'Users' table in that order.

## Projects column matches User projects table

When source checks assigned projects in the list row: `'Projects'` column shows `'Project name'` + `'User role'`, the same assignments as `'User projects' table` on `'User Details'`. Apply this whenever a case checks that column.

**Preconditions**
1. Users with the following parameters are created: 'Project Ann' name and 'project.ann@example.com' email assigned to 'Alpha' project with 'Lead' user role and 'Beta' project with 'Viewer' user role; 'Project Ben' name and 'project.ben@example.com' email assigned to 'Alpha' project with 'QA' user role and 'Gamma' project with 'Lead' user role; 'Project Cam' name and 'project.cam@example.com' email assigned to 'Beta' project with 'Lead' user role and 'Gamma' project with 'Viewer' user role; 'NoProject Dana' name and 'noproject.dana@example.com' email.
2. Log in as Admin
3. Open the 'Users List' page

**Steps / Expected**
1. Check values in 'Projects' column on 'Users' table  
   **Expected:** Cells in 'Projects' column on 'Users' table show 'Project name' and 'User role' for each assigned project.
2. Click the 'View' button on the 'Users' table where 'User name' cell has 'Project Ann' value  
   **Expected:** 'User Details' page is displayed.
3. Check 'Project name' and 'User role' columns on 'User projects' table  
   **Expected:** Values in 'Projects' column on 'Users' table match 'Project name' and 'User role' columns on 'User projects' table.

## T14 — Rows Per Page asserts dropdown and row count

Seed **named** entities (no bare `At least N … are created`). Tests reuse data; there is no delete API. To assert exactly N rows, create **at least N + 1** entities (e.g. `'50'` rows → **51** named rows).

**Preconditions**
1. Users with the following parameters are created: 'Page Size 01' name, 'page.size.01@example.com' email and 'User' TestTrack Role; … through 'Page Size 51' (name every user; max asserted page size + 1).
2. Log in as Admin
3. Open the 'Users List' page

**Steps / Expected**
1. Select '10' value in 'Rows Per Page' dropdown on the 'Paginator'  
   **Expected:** 'Rows Per Page' dropdown on the 'Paginator' has '10' value. There are '10' rows on 'Users' table.
2. Select '50' value in 'Rows Per Page' dropdown on the 'Paginator'  
   **Expected:** 'Rows Per Page' dropdown on the 'Paginator' has '50' value. There are '50' rows on 'Users' table.

## Date of creation sort — order of entities, not date cell text

Backend timestamps are not controllable; the grid often shows **date without time**, so same-day rows share one cell value. Seed templates **in create order**, check **order of templates**, prove with name order (newest-first = reverse create order).

**Preconditions**
1. Templates with the following parameters are created in this order: 'Tpl Sort A' name; 'Tpl Sort B' name; 'Tpl Sort C' name
2. Log in as Admin
3. Open the 'Test Case Templates' page

**Steps / Expected**
1. Check order of templates on 'Templates table'  
   **Expected:** Values in the table are sorted by date of creation in descending order. Templates with 'Tpl Sort C' name; 'Tpl Sort B' name; 'Tpl Sort A' name are listed on the 'Templates' table in that order.

## Relative position needs sibling rows

**Preconditions**
1. Template with 'base case' name is present in the system
2. Templates with the following parameters are created in this order: 'Tpl Pin Extra 01' name; 'Tpl Pin Extra 02' name
3. Log in as Admin
4. Open the 'Test Case Templates' page

**Steps / Expected**
1. Check the first row on the 'Templates table'  
   **Expected:** Template with 'base case' name is displayed at the top of the 'Templates' table.
2. Click 'Sort' icon on 'Date of creation' column header on 'Templates table'  
   **Expected:** Template with 'base case' name is displayed at the top of the 'Templates' table.

## Column presence — headerless Actions, no seed

`'Actions'` on `'Templates table'` has no header text but is a real column. Checking columns does not require seeding rows or asserting row action buttons.

**Preconditions**
1. Log in as Admin
2. Open the 'Test Case Templates' page

**Steps / Expected**
1. Check 'Template name', 'Date of creation', 'Projects in use' and 'Actions' columns on 'Templates table'  
   **Expected:** 'Template name', 'Date of creation', 'Projects in use' and 'Actions' columns are displayed on the 'Templates table'.

## UI create — unique name with `[RANDOM_POSTFIX]`

Project / user / template names cannot be re-created identically (no delete API). For scenarios that **Add/Save** a new entity, use a stable base name plus the literal token `[RANDOM_POSTFIX]`. Repeat that exact string in expected results. Precondition seeds that are meant to be reused stay concrete (no token).

**Preconditions**
1. Log in as Admin
2. Open the 'Projects' page
3. Click the 'Add Project' button on the 'Projects header'
4. Set a value, e.g. 'Create New Proj Admin_[RANDOM_POSTFIX]', in 'Project Name' textfield on the 'Add Project' dialog
5. Set a value, e.g. 'Create new project description', in 'Description' textfield on the 'Add Project' dialog
6. Set a value, e.g. 'https://create.new.site.example.com', in 'Official Site' textfield on the 'Add Project' dialog
7. Set a value, e.g. 'https://create.new.bugs.example.com', in 'Bug Tracker' textfield on the 'Add Project' dialog

**Steps / Expected**
1. Click the 'Add' button on the 'Add Project' dialog  
   **Expected:** 'Add Project' dialog is closed. 'Success notification message' is displayed. Project with 'Create New Proj Admin_[RANDOM_POSTFIX]' name is listed on the 'Projects' table.

## Missing map symbol

If a control is not in `ui-map.json`: still use a proposed Title Case name in the phrase, add `ui_map_missing`, list a JSON patch in chat, **do not write** `ui-map.json`. Continue normalizing (propose-and-continue).

## Thin source + unknown page (template)

Source may be only: precondition `Login as Admin`; step `Open a test run page`; expected `A test run page is opened`.

**Skill behavior:** inventory → map miss → repo miss → OpenAPI relation walk (test run needs project + release + scope; `testCases` optional) → live UI for URL/chrome → propose map; do not apply until approved.

**Normalized illustration** (prefix `T1OTRP` from modeled title `T1_Open Test Run Page`):

**Preconditions**
1. Via TestTrack API: project with 'T1OTRP_Open Test Run Proj' name, 'T1OTRP open test run page description' description and 'Active' status is created; test scope 'T1OTRP_Scope_[RANDOM_POSTFIX]' is created in the project; release 'T1OTRP_Release_[RANDOM_POSTFIX]' is created in the project including test scope 'T1OTRP_Scope_[RANDOM_POSTFIX]'; test run 'T1OTRP_Run_[RANDOM_POSTFIX]' is created in release 'T1OTRP_Release_[RANDOM_POSTFIX]' for test scope 'T1OTRP_Scope_[RANDOM_POSTFIX]'
2. Log in as Admin

**Steps / Expected**
1. Open the 'Test Run' page for 'T1OTRP_Run_[RANDOM_POSTFIX]' run with 'T1OTRP_Release_[RANDOM_POSTFIX]' release and 'T1OTRP_Open Test Run Proj' project parent entities by URL  
   **Expected:** 'Test Run' page for 'T1OTRP_Run_[RANDOM_POSTFIX]' run with 'T1OTRP_Release_[RANDOM_POSTFIX]' release and 'T1OTRP_Open Test Run Proj' project parent entities is opened. 'Run Name' label on the 'Test Run header' has 'T1OTRP_Run_[RANDOM_POSTFIX]' value.

URL pattern discovered: `/projects/{projectId}/releases/{releaseId}/test-runs/{testRunId}`. Opened assert mirrors the same typed ids as Open. `'Run Name'` / `'Test Run header'` are proposed map names until applied.

Apply the same pattern to any thin “open unknown entity page” source (expand seeds from OpenAPI; typed Open + matching opened).

## Not automatable

Always normalize known preconditions and mappable steps. Leave **as source prose only** the vague/unmappable phrases (email content, external login from email, other-user session / forced logout, re-login as that user for permissions). Add `not_automatable` on those phrases — do not skip normalizing the rest of the scenario. Prefix `intent` / CSV `Summary` (CSV emit currently DISABLED) with **`[not_automatable] `** when any such phrase remains. Do **not** use `[not_automatable]` for **Blocked scenario** gaps (unknown UI/API — ask the user instead).

## Batch

Omit `scenarioName`. One JSON (`scenarios.length` = leaf-folder count) under `reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.json` (same stem as the approval MD). Matching `.csv` is DISABLED (see csv-format.md). No per-case files. No other folders.
