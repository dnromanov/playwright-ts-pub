# Codegen rules — scenario → Playwright specs

Project-wide. Apply on every Analyze/Apply run.

## Scope

| Allowed writes (Apply) | Forbidden |
|------------------------|-----------|
| `tests/ui/**/*.spec.ts` | `ui/`, `api/`, `config/`, `support/` |
| `tests/api/**/*.spec.ts` | New page/module/control/API/entity classes |
| Skill reports `*.codegen.md` / `*.codegen.applied.md` | Editing `ui-map.json`, TestTrack |

All call sites must already exist in the repo (or be Ready in inventory).

## Inventory gate

When `.inventory.json` is provided:

- Any item with `status` `missing` or `partial` → **Block codegen** for the run
  (or at minimum for every scenario that `usedBy` that symbol). Tell the user to
  run `autotest-gap-implementer` first.
- Use `usedBy[].refs[].use` as the primary call-site hint for each phrase.
- Prefer Ready symbols; never invent Missing APIs/pages.

When inventory is omitted: scan `ui/`, `api/`, `config/`, `support/`. If a
required symbol cannot be found → **Blocked** row (do not invent).

## UI vs API placement

| Scenario shape | Folder |
|----------------|--------|
| Any UI navigation / click / fill / assert on pages/modules | `tests/ui/…` |
| Only API preconditions + API asserts (no UI steps) | `tests/api/…` |

API seeds inside a UI scenario stay in that UI spec (`beforeAll` / per-test setup).

## Path mapping (`folderPath`)

Source: bundle `folderPath` or `scenario.source.folderPath`
(e.g. `Domain Level > User Management > View all users`).

1. Split on `>` and trim segments.
2. Split each segment into **words** (whitespace).
3. **Directories** = all segments except the last → each segment to **camelCase**
   (`Domain Level` → `domainLevel`, `User Management` → `userManagement`).
4. **File** = last segment → camelCase + `.spec.ts`
   (`View all users` → `viewAllUsers.spec.ts`).
5. Prefix with `tests/ui/` or `tests/api/` per classification above.

Example:

`Domain Level > User Management > View all users` + UI  
→ `tests/ui/domainLevel/userManagement/viewAllUsers.spec.ts`

If the target `.spec.ts` already exists → **patch/append** new tests; do not
duplicate an existing `test('same title', …)`.

## Feature project + postfix

### Acronym

Take the **first letter of every word** in `folderPath` (all segments), uppercase.

`Domain Level > User Management > View all users` → **`DLUMVAU`**

### Postfix (`[RANDOM_POSTFIX]`)

**Runtime**, not baked in at Analyze/Apply. Generate a **6-character** token from
`[A-Za-z0-9]` when the spec runs so each Playwright run gets a **unique** value.

Rules:

1. Emit a local helper in the `.spec.ts` (e.g. `randomPostfix()`), same spirit as
   other runtime tokens — do **not** hard-code a planned postfix string in the file.
2. Call it once per run in `beforeAll` (or describe setup) and store in
   `FEATURE_POSTFIX` / `let featurePostfix` so the serial suite shares one value.
3. That runtime value is shared within the run by:
   - Feature project name: `{ACRONYM}_${featurePostfix}` (e.g. `DLUMVAU_aB3x9K`)
   - Every `[RANDOM_POSTFIX]` replacement in that file’s scenarios
4. Approval MD: document **runtime** (no fixed sample required). Do not treat a
   planned Analyze example as the Apply constant.

### When to create the feature project (`beforeAll`)

**Create** via existing `ProjectApi.addProject` + `ProjectEntity` when scenarios
need a shared project context and none of the skip rules apply.

**Skip** feature-project creation when **any** of:

- A scenario already creates/seeds its **own** project (API or UI)
- A scenario must run against an **existing named** project from the phrase
- Scenarios need **no project context** (e.g. Administration / Users List only)

Document the decision in the approval MD (`featureProject: create | skip` + reason).

## Sequential execution (required)

Generated files must run tests **one after another** (no parallel inside the file),
but **continue after a failure** (later tests still run).

```typescript
import { test, expect } from '../../../support/fixtures'; // adjust relative depth

// Do NOT use test.describe.configure({ mode: 'serial' }) —
// serial mode skips all remaining tests after the first failure.
// Order comes from playwright.config `fullyParallel: false` (and workers as configured).

test.describe('View all users', () => {
  let featurePostfix = '';
  let featureProject = '';
  // track created entity ids for afterAll cleanup

  test.beforeAll(async () => {
    featurePostfix = randomPostfix(); // unique per run
    featureProject = `DLUMVAU_${featurePostfix}`;
    // create feature project only when planned
  });

  test.afterAll(async () => {
    // delete deletable entities via API; then archive feature project if created
  });

  test('T1_Admin can access Users List from Administration Panel', async ({ testContext }) => {
    // …
  });
});
```

- Rely on repo `fullyParallel: false` for in-file order; do not use `mode: 'serial'`.
- Shared `beforeAll` / `afterAll` for project + cleanup (still runs after failures).
- **`test()` title** = full scenario `title` (e.g. `T1_Admin can access…`).

Use `support/fixtures` `test` / `testContext` for UI specs (same as `tests/ui/login.spec.ts`).
API-only specs may use `@playwright/test` + `api/` clients like `tests/api/projects.spec.ts`.

## Mapping phrases → code

Order of preference:

1. Inventory `usedBy.refs` (`kind`, `index`/`sourceOrder`, `part`, `use`)
2. Existing helpers on pages/modules/APIs already in repo
3. Compose Ready controls (`click`, `fill`, `expectVisible`, BaseTable helpers)

Preconditions starting with `Via TestTrack API:` → `*Api` / `*Entity` calls in
setup (prefer `beforeAll` or start of test).  
`Log in as {role}` → `getUserByRole` + `loginPage.logIn`.  
`Open the '{page}' page` → page `open()` / `goto`.

Do **not** generate step definitions outside Playwright `test()`.

## Tokens (`[…]`)

Canonical definitions live in
[../normalize-testtrack-scenario/SKILL.md](../normalize-testtrack-scenario/SKILL.md)
and `phrase-templates.md`. This skill **must not invent new token kinds**.
Unknown `[TOKEN]` → **Blocked**.

| Token | Resolve when | Behavior |
|-------|--------------|----------|
| `[RANDOM_POSTFIX]` | **Runtime** (once per run in `beforeAll`) | Unique 6-char `[A-Za-z0-9]` each Playwright run; shared for feature project + all `[RANDOM_POSTFIX]` in the file for that run — never hard-code at Apply |
| `[CURRENT_DATE]` / `[CURRENT_DATE:<format>]` | **Runtime** in test | Format with same rules as UI (see normalize notes); prefer explicit format suffix |
| `[CURRENT_DATETIME:…]` | **Runtime** | Same |
| `[WEEKDAY]` | **Runtime** | Weekday name consistent with UI locale |
| `[AUTO_NUMBER]` / `[AUTO_NUMBER:<pattern>]` | **Runtime** | Assert/extract per pattern; do not hard-code a guessed number |
| `[FROM_SYSTEM: …]` | **Analyze ask → user supplies → Apply** | Never invent. List distinct flags in approval MD; Apply only after values provided |

Runtime helpers may live as local functions inside the generated `.spec.ts` (or
reuse a shared test util **only if it already exists** — do not create new
`support/` helpers in this skill unless the user explicitly asks).

## Cleanup (`afterAll`) — reverse dependency order

Teardown must follow **OpenAPI entity relationships** the same way
normalize-testtrack-scenario **Gate 3** walks create chains — but **in reverse**:
remove **dependents / children first**, then parents.

### Sources (priority)

1. Inventory `cleanupOrder` + items with `purpose: "cleanup"` and Ready `apiMethod`s
2. Live/repo OpenAPI (`v3/api-docs`) + [../normalize-testtrack-scenario/openapi-notes.md](../normalize-testtrack-scenario/openapi-notes.md)
3. Existing `api/*Api.ts` methods only — **never invent** endpoints or clients

### Algorithm

1. Collect every entity id created during `beforeAll` / tests (scopes, folders,
   cases, runs, users, feature project, …).
2. Build a dependency graph from OpenAPI (`$ref`, path nesting, notes): e.g.
   test cases and folders live under a test scope; test runs reference
   project/release/scope; assignments reference user+project.
3. **Topological teardown**: delete/deactivate/unassign leaves first.
   Illustration: before `TestScopeApi.deleteTestScope(scopeId)`, delete/remove
   test cases and folders (and runs tied to that scope) under it; then delete
   the scope; archive the feature project **last** when this file created it.
4. Prefer operations in this order when OpenAPI offers several: **delete** →
   **deactivate / unassign** → **archive**. If OpenAPI has no cleanup op → skip
   that entity (log); do not invent.
5. Call only Ready inventory cleanup methods / existing repo APIs. Missing
   cleanup method → Analyze **Blocked** (run gap-implementer first).

### Defaults to confirm against OpenAPI (not a substitute for the walk)

| Later (parent) | Remove earlier (children / dependents) |
|----------------|----------------------------------------|
| test scope | folders, test cases, test runs using that scope |
| folder | nested files / cases under folder |
| project (archive) | runs, scopes, releases, assignments created under it when deletable |
| user (delete/deactivate) | project assignments for that user when required |

Best-effort: log and continue if one delete fails; still attempt remaining
parents (including feature-project archive).

## not_automatable

Skip steps/preconditions marked `not_automatable` / intent `[not_automatable]`.
List under Out of scope in the approval MD — do not generate asserts for them.

## Chrome module matrix

Wire asserts to the **ui-map module**, not the nearest-looking class:

| Assert intent | Module / symbol | Forbidden |
|---------------|-----------------|-----------|
| App nav (Projects, Administration, logged-in name menu) | `PageHeader` (`app-header`) | Using PageHeader for User Details title |
| Administration list page title | `AdministrationHeader` | — |
| User name / Activate / Deactivate / Edit on details | `UserDetailsHeader` (`.user-details__header`) | `PageHeader.userNameLabel` for details name |
| Status tabs Active / Inactive / Invited | `UserFilter` | Generic `role=button` tabs if module uses toggles |

If inventory/repo lacks the required module → **Blocked** (gap-implementer), do not
substitute another chrome module to force a green plan.

## Search / sort honesty

1. **Search match mode** — If scenario says “exact” but ui-map / live Search
   container only supports contains (no exact mode), Analyze must either:
   - **Blocked** (product cannot preserve exact-only intent), or
   - Plan contains-based asserts + explicit note that exact is **not** coded
     (fixer/product_defect later — do not silently claim exact).
2. **Sort both directions** — When scenario requires asc and desc:
   - Prefer one live verify of click1 direction, **or**
   - Plan `sortIcon` clicks with expects labeled TBD / “fixer aligns click order”
     — do **not** hardcode click1 → asc if unverified.
3. Never drop a direction just because the first click was surprising.

## Seed helpers

Local `seedUser` / `seedProject` / similar in generated specs must call Ready
**upsert** APIs (`UserApi.addUser`, `ProjectApi.addProject`, …) only — never
assume bare POST succeeds on re-run. Set required fields; track ids for
`afterAll`. Do not invent a second create path that bypasses upsert.

## Lessons learned (do not regress)

### Seed users (and similar entities)

When calling `UserApi.addUser` from a local `seedUser` helper, set required
fields even if the API also defaults them:

- `username` (required; typically same as `email`)
- `status: 'ACTIVE'` (omit → API **500**); for inactive seeds set `status: 'INACTIVE'` on create — **never** `deactivateUser` if you still need hard delete
- `type: 'INTERNAL'` (omit → API **500**)
- `isExternal: false`
- `userProjects: []`
- `password: 'Autotest1!'` (API 400 if null/empty)
- assert returned `id != null`; track for `afterAll`
- rely on API upsert-by-email (do not POST-only wrappers)
- do not use Swagger placeholder values like `email: "string"` (API **500**)
- cleanup: `unassignAllProjects` → `deleteUser`; `DELETE /api/v1/user/{id}` works only if `deactivateUser` was never called on that id

### Grid asserts: no stale count + nth

After filter/search, row count changes while the table re-renders.

Forbidden:

```typescript
const count = await cells.count();
for (let i = 0; i < count; i++) {
  await expect(cells.nth(i)).toContainText(substring);
}
```

Required: use Ready `BaseTable` helpers (`expectRowsListed`, `expectCellContains`,
…) or `expect(async () => { const texts = await cells.allTextContents(); … }).toPass({ timeout: TestConfig.getTimeoutMs() })`.

Prefer `await table.searchColumn(…)` then `await table.expectRowsListed(…)`.

### Action timeouts

Do not configure unlimited action timeouts in generated tests. Missing locators
must fail within project `actionTimeout` (`TestConfig.getTimeoutMs()`), not the
full test `timeout`.

Bare `expect(…).toPass()` defaults to timeout `0` (test timeout) and does **not**
use `expect.timeout` — always pass `{ timeout: TestConfig.getTimeoutMs() }`, or
rely on `expect.toPass.timeout` in `playwright.config.ts`.

## Quality bar

- TypeScript compiles with existing fixtures/imports
- Relative imports correct for nested `tests/ui/...` depth
- No duplicate test titles in a file
- Sequential in-file order without `mode: 'serial'` (continue after failure); runtime `randomPostfix()` documented in file (not a baked-in constant)
- Chrome module matrix respected; search/sort honesty noted or Blocked
- Seeds go through upsert `add*` only
- Evidence in approval MD: inventory ref / repo path / OpenAPI — not old yml
