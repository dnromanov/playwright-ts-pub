# Mapping rules: phrases → TypeScript symbols

Project-wide. Use with `../normalize-testtrack-scenario/ui-map.json` and
`phrase-templates.md`. Named pages/dialogs are illustrations.

## Naming helpers

| From | To |
|------|-----|
| ui-map page `name` (Title Case, e.g. `Users List`) | `{PascalWithoutSpaces}Page` → `UsersListPage`; file `ui/pages/UsersListPage.ts` |
| ui-map module `name` (e.g. `Add User`, `Page header`) | PascalCase class: `AddUser`, `PageHeader`; dialogs prefer `ui/modules/dialogs/{Name}.ts` or `{Name}Dialog.ts` if that pattern appears in repo |
| ui-map control `field` | Exact field / registry key (e.g. `userNameLabel`) — never invent when map has `field` |
| API entity noun (`project`, `user`, `template`, …) | `{Entity}Api` + `{Entity}Entity` — `ProjectApi` / `ProjectEntity` |
| Compound UI flow with existing convention | Named `uiMethod` on page/module (e.g. `LoginPage.logIn`) |

`toPascal(name)`: remove spaces and `&`, keep letters/digits; `Releases & Results` → `ReleasesResultsPage` (page) / document alias in notes if a shorter existing class name is found.

## Kind catalog

| kind | symbol examples | proposedPath pattern |
|------|-----------------|----------------------|
| page | `UsersListPage` | `ui/pages/UsersListPage.ts` |
| module | `PageHeader`, `AddUser` | `ui/modules/PageHeader.ts` / `ui/modules/dialogs/AddUser.ts` |
| control | `UsersListPage` / module + `.userNameLabel` | owning page/module file |
| uiMethod | `LoginPage.logIn` | owning page/module file |
| api | `ProjectApi` | `api/ProjectApi.ts` |
| apiMethod | `ProjectApi.addProject` | `api/ProjectApi.ts` |
| entity | `ProjectEntity` | `api/entity/ProjectEntity.ts` |
| config | `getUserByRole`, `TestConfig` | `config/TestUsers.ts` / `config/TestConfig.ts` |
| fixture | `test` fixture / `TestContext` | `support/fixtures.ts` / `support/TestContext.ts` |

## Phrase → symbols

### Auth

| Phrase pattern | Required symbols |
|----------------|------------------|
| `Log in as {role}` | `uiMethod` `LoginPage.logIn(user: TestUser): Promise<void>`; `config` `getUserByRole`; role must exist on `UserRole` / `TestUsers` (Partial if role missing) |
| `Click the 'Log Out' button on the 'User menu'` | `module` user-menu owner + `control` for Log Out (`field` from map) |
| Sign Out / Login form asserts | `page` `SignOut`/`Login` pages + module controls from map |

### Navigate / page state

| Phrase pattern | Required symbols |
|----------------|------------------|
| `Open the '{pageName}' page` (any Open/by-URL variant) | `page` `{Page}Page`; `uiMethod` open/goto or `pageUrl` + navigation helper — Partial if class exists without navigation |
| `'{pageName}' page is opened` / `is displayed` | same `page` (assert helpers optional `uiMethod`) |
| `Refresh the page` | fixture/page `reload` — note as `uiMethod` on `BasePage` or Playwright `page.reload` via fixture; do not invent a new page class |

### Click / input / dialog

| Phrase pattern | Required symbols |
|----------------|------------------|
| `Click the '{controlName}' {pattern} on the '{moduleName}'` [dialog] | `module` for moduleName; `control` map `field`; parent `page` if module is page-scoped |
| Table row actions (`where '{columnName}' cell has '{value}'`) | table `module` + row-action `control` + optional `uiMethod` for row lookup |
| `Set … in '{controlName}' textfield and click '{submitName}' button on '{moduleName}'` | module + both controls; optional compound `uiMethod` |
| `'{moduleName}' dialog is displayed` / `closed` | dialog `module` class |

### Assert / Verify / Check

| Phrase pattern | Required symbols |
|----------------|------------------|
| `'{controlName}' {pattern} on the '{parentModule}' … has … value` / `is displayed` / enabled | same as click: module + control field; assert via control helpers (`BaseControl` / Label) — mark control Ready if field exists even if no dedicated assert method |
| Checkbox Check/Uncheck vs Verify | control on module; Check/Uncheck → interaction method; Verify → assert |

### Via TestTrack API (preconditions)

Every phrase starting with `Via TestTrack API:` requires API + entity (+ method):

| Seed subject (parse from phrase) | api | entity | apiMethod (propose; align if repo differs) |
|----------------------------------|-----|--------|-----------------------------------------------|
| project | `ProjectApi` | `ProjectEntity` | `addProject` (exists); list/filter as needed |
| user / Users with … | `UserApi` | `UserEntity` | `addUser` / assign-to-project variants |
| template / Templates | `TemplateApi` | `TemplateEntity` | `addTemplate` |
| test scope | `TestScopeApi` | `TestScopeEntity` | `addTestScope` |
| folder | `FolderApi` | `FolderEntity` | `addFolder` |
| test case | `TestCaseApi` | `TestCaseEntity` | create-in-folder method (repo may already have TestCaseApi for different purpose — still map; Partial/Missing by scan) |
| release | `ReleaseApi` | `ReleaseEntity` | `addRelease` |
| test run | `TestRunApi` | `TestRunEntity` | `addTestRun` |

Also require `api` auth stack when any API seed exists: `ApiAuthContext` / `AuthApi` — classify from `api/auth/` (usually Ready).

UI-only creates (Add dialog, no `Via TestTrack API:`) do **not** require Api/Entity for that create; they require dialog module + controls.

### Cleanup APIs (post-test environment)

Whenever a scenario **creates** a persistent entity (API seed **or** UI Add/Save/invite
that persists), also inventory the **cleanup** `apiMethod` (and owning `api` if not
already listed) so scenario-codegen can tear down after the last test.

**Consult OpenAPI + openapi-notes** (same spirit as normalize Gate 3) — do **not**
hard-code “no delete” from memory. Prefer, in order:

1. OpenAPI `DELETE` on the resource
2. Else documented deactivate / unassign / archive (`POST …/deactivate`, `POST …/archive`, …)
3. Else **Out of scope** cleanup (cannot clean via API) — list in Out of scope with reason, **not** Missing

Propose method names aligned with repo style; classify by scan:

| Created entity | Typical cleanup symbol (confirm in OpenAPI) | Notes |
|----------------|-----------------------------------------------|--------|
| test run | `TestRunApi.deleteTestRun` | `DELETE /api/v1/testrun/{id}` |
| test case | cleanup only if OpenAPI exposes delete; else out_of_scope | often no delete — verify |
| folder | `FolderApi.deleteFolder` | `DELETE /api/v1/folders/{id}` — after nested cases/files |
| test scope | `TestScopeApi.deleteTestScope` | `DELETE /api/v1/testscopes/{id}` — after folders/cases/runs under it |
| template | `TemplateApi.deleteTemplate` | `DELETE /api/v1/templates/{id}` when present |
| user | `UserApi.deleteUser` and/or `UserApi.deactivateUser` | delete vs deactivate per OpenAPI / product rules |
| project | `ProjectApi.archiveProject` | usually archive, not delete (`POST /api/v1/project/{id}/archive`) |
| user↔project assign | `UserApi.unassignUserFromProject` / unassign-all | when assignment was created |

Set inventory item `purpose: "cleanup"`. Refs: `part: "cleanup"`,
`use` like `await TestScopeApi.deleteTestScope(scopeId)` (afterAll).

Also emit top-level **`cleanupOrder`**: ordered list of cleanup symbols /
entity kinds **children first, parents last**, derived from OpenAPI `$ref` /
relation walk (e.g. test cases / folders under a scope **before**
`deleteTestScope`; then archive project last if the feature project was created).
See [../autotest-scenario-codegen/codegen-rules.md](../autotest-scenario-codegen/codegen-rules.md).

### Config / fixtures

| Need | Symbols |
|------|---------|
| Any `Log in as` | `getUserByRole`, `TestUser`, credentials via `TestConfig` |
| Base URL / SSO | `TestConfig` |
| Spec wiring (note once per run if UI steps exist) | `support/fixtures.ts` Playwright `test` fixture; `TestContext` if used |

### Out of scope

Do **not** emit page/api symbols for:

- Steps/preconditions marked `not_automatable` in normalize ambiguities or skill notes
- Email content / external non-app login / other-user session / forced logout requiring a second browser, when left as source prose
- List those under Out of scope with the phrase text only

### ui-map gaps

If page/module/control name cannot be resolved in `ui-map.json`:

- Still propose a Title Case map name + PascalCase class/`field` guess
- Add a **ui-map gap** row (not the same as Missing code): status note `ui_map_missing`
- Do **not** edit the map in this skill

### Deduplication

Key = `kind` + fully-qualified `symbol` (e.g. `apiMethod:ProjectApi.addProject`).
Merge `usedBy` by `testCaseId`: keep one entry per scenario; **concatenate** `refs`
(dedupe identical `kind` + `index`/`sourceOrder` + `part` + `use`).
Merge `derivedFrom` phrase snippets (cap ~5 examples per symbol).

### Usage refs (`usedBy` → step + method)

Every symbol **must** record **where** in each scenario it is needed and **which**
method/field the future autotest should call — not only the scenario title.

For each phrase that requires the symbol, append a `refs[]` entry under that
scenario’s `usedBy` object:

| Field | When | Value |
|-------|------|--------|
| `kind` | always | `precondition` or `step` |
| `index` | `kind=precondition` | **1-based** index in `scenario.preconditions[]` (same as numbered Preconditions `1.`, `2.`, …) |
| `sourceOrder` | `kind=step` | `step.sourceOrder` from the normalized JSON |
| `part` | always | `precondition` \| `action` \| `expected` \| `cleanup` |
| `phrase` | always | Short snippet from that phrase (enough to re-find it) |
| `use` | always | Intended codegen call site (see below) |

**`use` (required):** a compact TypeScript-ish call that names the inventory
`symbol` (or its field) as it should appear in the generated autotest at that
step. Prefer `proposedSignature` / map `field` names.

Examples:

| Phrase drives | Example `use` |
|---------------|---------------|
| `Log in as Admin` | `await loginPage.logIn(getUserByRole('Admin'))` |
| `Open the 'Users List' page` | `await usersListPage.open()` |
| `Click the 'Search' icon on 'User name' column…` | `await usersTable.searchIcon('User name').click()` |
| Search icon + Search container set/click | `await usersTable.searchColumn('User name', 'Joh')` |
| `Users with … are listed` (expected) | `await usersTable.expectRowsListed([{ name, email }])` |
| `Via TestTrack API: Users … are created` | `await UserApi.addUser(entity)` |
| `assigned to '{project}' …` | `await UserApi.assignUserToProject(userId, projectId, role)` |
| Cleanup after scope create | `await TestScopeApi.deleteTestScope(scopeId)` (`part: "cleanup"`) |
| Page/module only (no method yet) | `usersListPage` / `ctx.getModule('UsersTable')` — still name the symbol |

One scenario may contribute **many** `refs` for the same symbol (e.g. login used in
step 1 and again later). Do **not** collapse multiple steps into a single
title-only `usedBy` row.

**Preconditions:** API seeds and data setup → `kind: "precondition"`,
`part: "precondition"`, `index` set.  
**Steps:** action phrases → `part: "action"`; expected phrases → `part: "expected"`
(separate refs when both action and expected need different symbols).  
**Cleanup:** afterAll teardown → `part: "cleanup"` (tie `index`/`sourceOrder` to the
create phrase that introduced the entity when possible).
