# Codegen rules

Project-wide. Apply on every Analyze/Apply run. Named pages are illustrations.

## Items to implement

| Inventory status | Action |
|------------------|--------|
| `missing` | Create file/symbol (or add member to new file created in same Apply) |
| `partial` | Patch existing file; add missing method/field/registry entry only |
| `ready` | Skip |
| `out_of_scope` | Skip |

Honor inventory `proposedPath` and `proposedSignature` unless the user commented
an override in the approval report. Prefer ui-map `field` names for control
registry keys.

## Dependency order

1. Control infrastructure (extend `ControlPattern` / add control classes) if needed
2. `entity` → `api` → `apiMethod`
3. `config` / `fixture` (rare)
4. `page` → `module` → `control` → `uiMethod`
   (tables: `ui/modules/tables/BaseTable.ts` before any concrete `*Table`)
5. `support/TestContext.ts` registration

**Merge by file:** all checked items that share one `proposedPath` become one
create/patch in Apply (e.g. `UsersTable` + `searchIcon` + `searchColumn`).

## Locator / endpoint resolution

Do **not** use existing project root `*.yml` or `.playwright-mcp/*.yml` as
locator evidence. Those files are not references for this skill.

### Priority (UI)

1. Inventory `proposedPath` / `proposedSignature` / `derivedFrom` / `evidence` /
   `usedBy[].refs` (`sourceOrder` / precondition `index` + intended `use` call site)
2. `../normalize-testtrack-scenario/ui-map.json` — page/module/control relations,
   navigation, `field`, `pattern`, aliases, notes (how to *reach* the entity)
3. Existing TypeScript in **`ui/`**, **`support/`**, **`tests/`** (and shared
   controls) — classes, methods, fields, registries, `pageUrl`, fixtures.
   Prefer reusing navigation/access helpers that already exist before inventing
   new ones (e.g. if `LoginPage.logIn` / `PageHeader.headerTabLink` can reach
   the target, use them).
4. Playwright MCP **live UI** — when the repo cannot supply a consistent
   locator/path for the symbol being created or patched. Login via existing
   `LoginPage.logIn` + `TestUsers` / `TestConfig`. See **Targeted live open**
   and **Live-evidence gate** below.

### Targeted live open

Do **not** re-snapshot fully mapped Login / Projects / Users List chrome *only*
to re-document them in chat or ui-map.

**Do** open that screen (login → navigate) when the Missing/Partial symbol **lives
on it** and repo/`ui/` cannot supply a proven locator — e.g. `UserFilter` toggle,
Search overlay class, `User Details header` root. Inspect the **specific control**,
not a full page walk for documentation.

### Live-evidence gate (UI controls)

For every **new or changed** control/`locatorSpec` in Analyze:

| Required in `.implement.md` | Forbidden |
|----------------------------|-----------|
| **Evidence:** live MCP citation — CSS/role used + short observation (e.g. `p-togglebutton`, `.p-popover` visible) | “Looks like PrimeNG button/overlay” with no live check |
| Or mark the item **Blocked** + Ask | Inventing `/unarchive`, guessing classes from memory |

ui-map alone is enough only when an **existing** Ready repo module already uses
the same locator successfully for that control. New modules always need live
evidence or Blocked.

### Priority (API)

1. Existing clients/entities under **`api/`** (and usage in **`tests/`**)
2. OpenAPI (live/spec) + `../normalize-testtrack-scenario/openapi-notes.md`
3. Never invent endpoints or DTO fields if none of the above resolve → **Blocked**
   (ask the user; do not probe-invent path names like `/unarchive` in Apply)

### When repo data is “inconsistent”

Treat as inconsistent (proceed to live UI / OpenAPI as needed) when any of:

- Class/file exists but required locator, `pageUrl`, registry key, or method is
  missing or clearly wrong vs ui-map
- Method/name exists but does not match the map control / `field` / navigation
- API client exists but endpoint/body shape conflicts with OpenAPI / openapi-notes

### New YAML snapshots (Apply only)

Do **not** write yml during Analyze. Do **not** read project-root `*.yml` or
`.playwright-mcp/*.yml`.

On **Apply**, create a **new** yml snapshot only when:

1. Repo data is inconsistent with ui-map / live UI for the symbol being written, or
2. The entity being created (page/module/control locators) sits on a page that was
   just located live and needs a fresh capture for that Apply

**Path:** `reports/<ddMMyyyy>/{stem}.implement.snapshots/<screenOrEntitySlug>.yml`
(same stem as the approval / applied reports; folder = leading date from stem).

**Once per Apply launch:** reuse a snapshot already written in this Apply for later
symbols that need the same screen; do not re-capture per inventory item.

**Cleanup:** keep snapshots until Apply finishes writing `.implement.applied.md`, then
**delete** the entire `{stem}.implement.snapshots/` folder. Ignore leftover
checked-in root ymls; do not delete them.

### Blocked

If still unknown after map → repo → OpenAPI/live UI → **Blocked** in the
approval MD (ask the user). On Apply, skip blocked items even if checked; list
them under Skipped in `.implement.applied.md`.

## Access workflow (per UI symbol)

```
1. Resolve target in ui-map.json (page / module / control + navigation)
2. Scan ui/, support/, tests/ for existing navigation and access methods
3. If usable and consistent → plan reuse / thin Partial patch
4. If missing or inconsistent → plan live UI inspection (MCP) for locators
5. On Apply: write/patch TS; write run-scoped yml under `*.implement.snapshots/`
   only if rules above require it; delete that folder after `.implement.applied.md`
```

## Page classes

Path: `ui/pages/{Name}Page.ts`. Extend `BasePage`.

Required shape:

```typescript
import { Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { TestConfig } from '../../config/TestConfig';

export class UsersListPage extends BasePage {
  readonly pageUrl = `${TestConfig.getBaseUrl()}/…`; // from map notes / existing repo / live URL

  constructor(page: Page) {
    super(page);
  }
}
```

- Prefer real path segments from existing page objects, map notes, or live URL.
- Navigation uses inherited `open()` / `goto()` unless inventory asks for a
  dedicated `uiMethod`. Prefer chaining existing page/module methods from the
  repo when the map says how to reach the page.

## Module classes

Path: `ui/modules/{Name}.ts` (dialogs: `ui/modules/dialogs/{Name}.ts` when the
map module is a dialog). Mirror `PageHeader` / `BaseDialog`:

- `static locatorSpec(name?: string)`
- `static nestedLocatorSpec(name?: string)` when nestable
- `constructor(scopeOrRoot, specOrFlag)`
- `protected createFromRoot(root): this`
- `protected get controlRegistry(): Record<string, ControlEntry>`
- Control fields / factories using ui-map `field` + `LocatorSpec`

Module root locators: prefer patterns already used in repo modules
(e.g. dialogs → `.p-dialog`) or live UI when creating new modules.

## Prefer base-class APIs (no duplication)

When Analyze/Apply designs a method or field that is **not specific** to one
subclass — it applies (or likely applies) to sibling types — implement it on the
**nearest shared base**, not on each child.

| Level | Put shared behaviour on | Examples |
|-------|-------------------------|----------|
| Controls | `BaseControl` | `click()`, visibility waits — **not** `Button.clickButton()` only |
| Dialogs | `BaseDialog` | footer `actionButton`, `closeButton` |
| Tables | `BaseTable` | `searchIcon`, `sortIcon`, `rowByCell`, `expectColumnOrder`, `expectRowsListed`, `expectCellContains` |
| Modules | `BaseModule` | `expectVisible` / `getControl` |

**Rules:**

1. Before adding a method on `Button` / `UsersTable` / etc., ask: would
   `Icon`, `Link`, `UserProjectsTable`, `Templates table` need the same API?
   If yes → base class.
2. Inventory `proposedSignature` on a concrete symbol may still name the child;
   on Apply, **lift** the body to the base and call/inherit from the child.
3. Approval MD should list lifted APIs under the base file (e.g. `BaseTable.ts`)
   when they are shared; note “inherited by …” on concrete rows.
4. Do **not** copy-paste the same helper into two table/control classes.

## Table modules

Grid / data-table modules (ui-map names ending in `table`, e.g. `'Users table'`,
`'User projects table'`, `'Projects table'`) live under **`ui/modules/tables/`**.

1. **First** (before any concrete table): `ui/modules/tables/BaseTable.ts` —
   `export abstract class BaseTable extends BaseModule`. Non-abstract shared
   fields/methods proven across grids (column header / search / sort / row /
   cell / expect helpers) live here. Concrete tables only add table-specific
   controls (e.g. `viewButton` wiring) and tighter `locatorSpec`.
2. Concrete tables: `ui/modules/tables/{Name}.ts` — `export class X extends BaseTable`.
3. Never place table modules at flat `ui/modules/{Name}Table.ts`; never extend
   `BaseModule` directly for a data grid once `BaseTable` exists.

Live UI commonality (PrimeNG): `p-table`, `span.headers` + `app-table-filters`,
`i.ic-search`, `img[alt=sort]`, `tbody tr` + last-column icon buttons.

## Controls

- Reuse `Button`, `Link`, `Label` when the pattern matches.
- If ui-map pattern is not in `ControlPattern` (`ui/controls/types.ts` today:
  `'link' | 'button'`), **extend** the union and add a thin class under
  `ui/controls/` (e.g. `TextField`, `Icon`, `Dropdown`) following `Label` /
  `Button` constructors (`LocatorSpec` or name overload).
- Register every control in `controlRegistry` with the correct `pattern` and
  either `control` or `factory` (parametrized map controls).

## uiMethods

Add methods on the owning page/module from `proposedSignature`. Implement with
existing controls when possible (click/fill/expect). Compound flows (e.g. column
search) may orchestrate Search icon + SearchContainer textfield/button.

Use Playwright `expect` for assert-style helpers when the signature is an
expectation helper.

## API + entity

Mirror `ProjectApi` / `ProjectEntity`:

- `export class XEntity extends BaseEntity` with optional fields + `toEntity` if
  table bindings are known
- `export class XApi extends BaseApi` with private endpoint constants,
  `mapEntity`, `static async` methods using `postEntity` / `postAllEntities` /
  `getEntity` / `putEntity` / `patchEntity` / `deleteEntity` as appropriate
- Endpoints **must** come from existing `api/` clients, OpenAPI, or
  openapi-notes — else Blocked

### Idempotent `add*` / create methods (required)

Many seeded entities (users, projects, templates, …) **cannot be deleted** (or
cleanup is unreliable). A bare `POST` fails when the same stable key already
exists from a prior run. Therefore every create-style `apiMethod` implemented
by this skill (`addUser`, `addProject`, `addTemplate`, …) must be **upsert**:

1. **Lookup** whether the entity already exists, using the **stable identity key**
   for that resource (user → email; project / template / release / test scope →
   name; others per OpenAPI / openapi-notes). Prefer, in order:
   - OpenAPI **`…/exists`** (or equivalent) when present
   - Else **list/get + filter** by that stable key (`/all`, search, or GET by
     unique field) — never invent an endpoint
2. **If exists (active / usable)** → **PATCH or PUT** when OpenAPI documents an
   update; else **reuse** the found entity (`id` set, return mapped). Do **not**
   `POST` again.
3. **If exists only as archived / inactive** → see **Archive / restore**; do not
   bare-POST a colliding name.
4. **If not exists** → **POST** create as usual.
5. Return the mapped entity (created or updated) so callers can track `id`.

Implement this **inside** the existing `add*` method names (not a separate
`ensure*` API unless inventory already names one). Cleanup methods stay separate
(`delete*` / `deactivate*` / `archive*` / `unassign*`).

### Upsert audit (required in `.implement.md`)

For **each** create-style `add*` / equivalent in the approval plan, include a
row (or bullet) with:

| Field | Example |
|-------|---------|
| Stable key | email / name / … |
| Exists / list path | `POST /api/v1/user/exists`, `POST /api/v1/project/all` + filters |
| On exists | PUT `/api/v1/user` + id / reuse project id |
| On archived / inactive | restore path **with evidence**, or **Blocked** |
| On missing | POST create path |

Bare `return this.postEntity(...)` with no lookup → invalid Apply for that method.

### Archive / restore

1. Prefer OpenAPI / openapi-notes for restore/unarchive/activate.
2. If undocumented: capture the **live** UI network call once, or ask the user.
3. **Forbidden:** inventing `POST /api/v1/project/{id}/unarchive` (or similar)
   from English naming alone.
4. **Allowed with evidence:** e.g. live probe shows `POST …/archive` on an
   ARCHIVED project returns `status: ACTIVE` (toggle) — then document toggle in
   the approval MD and implement `unarchiveProject` as that proven call.

## TestContext wiring

When Apply creates a new page or module, patch `support/TestContext.ts`:

- Lazy private field + getter for pages (same as `loginPage` / `projectPage`)
- `getPageByName` case using ui-map page **name** (e.g. `'Users List'`)
- `moduleRegistry` entry with `create` / `createNested`

Do not remove existing registrations.

## `tests/` usage

Read-only reference for how pages/APIs are already called. Do **not** generate
or edit specs under `tests/` in this skill.

## Partial patches

- Prefer minimal surgical edits (add method/field/registry key).
- Do not reformat unrelated code.
- If inventory marks Partial but the member already exists on re-scan, skip and
  note in `.implement.applied.md` as already present.

## Analyze vs Apply file writes

| Artifact | Analyze | Apply |
|----------|---------|-------|
| Application `.ts` | No | Yes (checked, non-blocked) |
| New yml under `{stem}.implement.snapshots/` | No | Yes (if needed; once per screen; delete after `.implement.applied.md`) |
| `.implement.md` (approval) | Yes | Read only |
| `.implement.applied.md` | No | Yes |
| `ui-map.json` | No | No (unless user asked) |
| Specs under `tests/` | No | No |
| Pre-existing `*.yml` / `.playwright-mcp/*.yml` as input | Never | Never |

## Lessons learned (do not regress)

Hard failures seen on Users List / View users. Apply on every Analyze/Apply.

### LocatorSpec: never CSS comma-OR

`LocatorSpec.locator('A, B')` under a chained scope becomes `scope >> A, B` →
`(scope >> A) OR B`. That breaks table/header chains and can match the wrong
`p-table` / extra `tablist`.

| Module | Correct | Forbidden |
|--------|---------|-----------|
| Tabs list | `[role="tablist"]` | `p-tablist, [role="tablist"]` |
| Users table | `.users__table p-table` | `.users__table p-table, p-table` |

### filter({ has / hasNot }): relative inner locator

Inner `has` / `hasNot` is evaluated from each candidate. Do **not** pass
`this.root.locator(...)` (ancestor path embedded → 0 matches under `th`/`tr`).

```typescript
// Correct
this.root.locator('thead th').filter({
  has: this.root.page().locator('span.headers', { hasText: exactText(name) }),
});
// Wrong
this.root.locator('thead th').filter({
  has: this.root.locator('span.headers', { hasText: exactText(name) }),
});
```

Same for `bodyRows` `hasNot`, `rowByCell` / `expectRowsListed` `has`.

### searchColumn waits for list reload

After Search click, wait for the OpenAPI list call (Users: `POST …/api/v1/user/all`
ok) before returning. Specs that assert rows immediately otherwise race the grid.

### UserApi.addUser defaults

Normalize before POST/PUT: `type ??= 'INTERNAL'`, derive `isExternal`,
`userProjects ??= []`, `password ??= 'Autotest1!'` (or any non-empty seed),
`status ??= 'ACTIVE'`.
Omitting `status` or `type` → API 500. Omitting `password` → API 400.
`username` is required (400 if empty); seeds may set it from `email`.
(`Password must not be null or empty`). Keep upsert-by-email.

## Quality bar

- TypeScript compiles with existing project patterns
- Locators/endpoints are evidence-backed (cite ui-map, repo path, OpenAPI, or
  live MCP — not old yml) in the approval MD; **new controls require live MCP**
- Every `add*` has an Upsert audit row; no bare-POST creates
- Archive/restore never invented without OpenAPI or live network evidence
- Post-Apply locator smoke passed (or failures listed + Blocked follow-up)
- One symbol → one clear owner file
- No drive-by refactors outside checked items + required ControlPattern/TestContext wiring
