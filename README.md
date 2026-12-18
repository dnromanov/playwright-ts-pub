# Playwright + TypeScript

End-to-end and API test project using Playwright Test and the Page Object Model.
API clients mirror the Java `cursor-automation` package (`com.automation.api`).

## Structure

```
api/                    # REST clients (BaseApi, ProjectApi, TestCaseApi, UserApi, auth/SSO)
  entity/               # DTOs (ProjectEntity, TestCaseEntity, UserEntity, …)
config/                 # TestConfig, TestUsers
tests/
  api/                  # API specs (e.g. projects.spec.ts)
  ui/                   # UI specs
    login.spec.ts
    projectLevel/       # Mirror TestTrack folderPath in codegen (domainLevel/…)
support/                # TestContext, Playwright fixtures
ui/
  pages/                # LoginPage, ProjectPage, UsersListPage, BasePage
  modules/              # Regions (PageHeader, HeaderNav, AdministrationHeader, UserFilter, …)
    dialogs/            # BaseDialog
    tables/             # BaseTable, UsersTable
  controls/             # Button, Link, Label, Dropdown, TextField, Icon, LocatorSpec, …
.cursor/
  mcp.json.example      # Copy to mcp.json; add personal TestTrack tokens locally
  cli.json              # CLI auto-approval for MCP
  rules/                # Agent rules (ui-map first, Context7 / Playwright MCP)
  skills/               # TestTrack → inventory → codegen pipeline (see below)
config.properties.example   # Copy to config.properties; fill passwords locally
reports/                # Playwright HTML report (generated)
test-results/           # Traces, video, screenshots on failure (generated)
playwright.config.ts    # api + ui projects; 600s default test timeout
```

Canonical UI names and step phrases for agents live in `.cursor/skills/normalize-testtrack-scenario/ui-map.json`.

## Setup

```bash
npm install
npx playwright install chromium
```

Copy local config (not committed) and replace placeholder URLs, OAuth client id, and
`@example.test` accounts with your environment:

```bash
# PowerShell — from repo root
Copy-Item config.properties.example config.properties
Copy-Item .cursor\mcp.json.example .cursor\mcp.json
```

Set per-role credentials (required for authenticated API calls / SSO):

```bash
# PowerShell — Admin example (used automatically for API calls)
$env:ADMIN_EMAIL="admin@example.test"
$env:ADMIN_PASSWORD="your-password"
```

Or put them in `config.properties` (`admin.email` / `admin.password`, and similarly for `manager`, `user`, `viewer`).

API calls authenticate automatically as Admin via lazy SSO in `ApiAuthContext` on the first request.

## Run tests

```bash
npm test                 # all tests
npm run test:api         # API project only
npm run test:ui          # UI project only
npm run test:headed      # headed browser
npm run test:debug       # Playwright Inspector
npm run report           # open last HTML report
```

Run one file (example):

```bash
npx playwright test tests/ui/projectLevel/domainLevel/userManagement/viewUsers.spec.ts --project=ui
```

Reports are written to `reports/playwright-report`. Failed UI tests keep trace, video, and screenshot under `test-results/`.

## Cursor MCP

This repo is set up for Cursor agents. Servers are declared in `.cursor/mcp.json`. CLI auto-approval for those servers is in `.cursor/cli.json`.

| Server | Kind | Use |
|---|---|---|
| `context7` | local (`npx @upstash/context7-mcp`) | Current Playwright / TypeScript docs |
| `playwright` | local (`npx @playwright/mcp@latest`) | Live browser: navigate, snapshot, confirm locators |
| `testtrack-auto` | HTTP MCP | Your autotest MCP endpoint (e.g. `https://api.example.test/api/mcp`) |
| `testtrack-stage` | HTTP MCP | Your stage MCP endpoint (e.g. `https://api.stage.example.test/api/mcp`) |

HTTP TestTrack servers send `Authorization: Bearer <token>` in headers. Copy `.cursor/mcp.json.example` to `.cursor/mcp.json` and paste a **personal token** there. That file is gitignored.

Agent workflow for UI work: prefer `ui-map.json` and existing `ui/` (see `.cursor/rules/prefer-project-ui-data.mdc`); query Context7 for Playwright APIs; use Playwright MCP only for unknown controls or states. For TestTrack fetch/search, call tools on the named server only (`testtrack-auto` or `testtrack-stage`). Mutating TestTrack create/edit tools only when you explicitly ask.

### Agent skills pipeline (`.cursor/skills/`)

Typical autotest flow:

**normalize** → **duplicate-analyzer** → **gap-analyzer** → **gap-implementer** → **scenario-codegen** → **codegen-fixer**

| Skill | Purpose |
|---|---|
| `normalize-testtrack-scenario` | Fetch cases via a named MCP server; rename; rewrite into canonical phrases using `ui-map.json`; **always re-evaluate Priority** (`Critical`/`High`/`Medium`/`Low`) from context. Ends with an **approval MD** under `normalize-testtrack-scenario/reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.md`. After you **approve**, writes matching `ddMMyyyy_HHmm_<runSlug>.json` (CSV emit **DISABLED**; `csv-format.md` rules kept). Does not edit `ui-map.json` unless map items are approved. Requires exact `mcpServer` (e.g. `testtrack-auto`). |
| `duplicate-analyzer` | Takes a normalize JSON; finds duplicate checks (intra-scenario → intra-bundle → vs **Automated** cases in the same `scopeId` via MCP). Writes an **approval MD** under `duplicate-analyzer/reports/<ddMMyyyy>/{stem}.deduped.md` (`stem` = source basename with skill postfixes stripped; **date folder = leading date from source stem, not today**). After you **approve**, writes matching `.deduped.json` (CSV emit **DISABLED**; `.deduped` postfix on both MD and JSON), using the **same phrase presentation** as normalize, backs up live cases under `duplicate-analyzer/sourceScenarios/`, and rewrites cases via `TestCaseApi` (GET → PUT → version bump). |
| `autotest-gap-analyzer` | Takes a deduped JSON; derives required Page/Module/Control/API/Entity/config symbols **and cleanup APIs** (delete/deactivate/archive from OpenAPI) for entities scenarios create; records step/precondition/cleanup **`use`** sites (`usedBy.refs`); emits `cleanupOrder` (children→parents); scans the repo; writes Ready/Partial/Missing `{stem}.inventory.md` + `{stem}.inventory.json` (schema **1.2.0**) under `autotest-gap-analyzer/reports/<ddMMyyyy>/` (`stem` = deduped basename with `.deduped` stripped — no new date/time prefix; **date folder = leading date from source stem, not today**; `.inventory` postfix on both). Read-only (no codegen, no TestTrack writes). |
| `autotest-gap-implementer` | Takes a gap-analyzer `.inventory.json`; proposes Missing/Partial TypeScript (including cleanup `apiMethod`s) in an approval MD under `autotest-gap-implementer/reports/<ddMMyyyy>/{stem}.implement.md` (`stem` = inventory basename with skill postfixes stripped — no new date/time prefix; **date folder = leading date from source stem, not today**; `.implement` postfix like `.deduped` / `.inventory`). Resolves via ui-map + existing `ui/`/`api/`/`support/`/`tests/` + OpenAPI + live MCP (not old yml; new yml only on Apply if needed). After **approve**, writes/patches sources and same-stem `.implement.applied.md`. No specs, no TestTrack writes. |
| `autotest-scenario-codegen` | Takes a `.deduped.json` (+ optional `.inventory.json`); plans Playwright specs from `folderPath` under `tests/ui` or `tests/api` (e.g. `…/domainLevel/userManagement/viewUsers.spec.ts`); serial `beforeAll`/`afterAll` feature project + `[RANDOM_POSTFIX]`; **afterAll cleanup in OpenAPI reverse-dependency order** (inventory `cleanupOrder` / Gate-3 walk); runtime date tokens; `[FROM_SYSTEM]` approval. Writes `{stem}.codegen.md` under `autotest-scenario-codegen/reports/<ddMMyyyy>/` (**date folder = leading date from source stem**). After **approve**, creates/appends **only** test files (no new `ui/`/`api/` symbols) and `{stem}.codegen.applied.md`. Blocks if inventory still has Missing/Partial (including cleanup). |
| `autotest-codegen-fixer` | Takes generated `.spec.ts` (e.g. after codegen); runs tests; fixes **automation bugs** in `tests/` and shared `ui/`/`api/`/`support/` immediately. **Site-alignment** expectation changes need approve via `{stem}.fixer.md` under `autotest-codegen-fixer/reports/<ddMMyyyy>/`, then Apply → `{stem}.fixer.applied.md`. Must not greenwash failures; scenario logic from deduped/normalize stays unchanged. |

Normalize / duplicate analysis do not write live TestTrack cases until you approve the matching report. Duplicate Analyzer apply uses `api/TestCaseApi.ts` (`getTestCaseById`, `updateTestCase`, `incrementTestCaseVersion`), not MCP edit tools.

Example apply script (after a deduped JSON exists):

```bash
npx ts-node --transpile-only .cursor/skills/duplicate-analyzer/scripts/rewrite-from-json.ts -- .cursor/skills/duplicate-analyzer/reports/<ddMMyyyy>/{stem}.deduped.json
```

## UI architecture

### Pages, modules, controls

- **Pages** (`ui/pages`) — full screens; open via page object `open()` or `testContext.getPageByName('Users List')`.
- **Modules** (`ui/modules`) — page regions (header, nav, filters, tables, dialogs). Each module owns:
  - `locatorSpec(name?)` — used by `getModule` (page root)
  - `nestedLocatorSpec(name?)` — used by `getModuleWithParent` (under a parent module)
  - `controlRegistry` — named controls (fixed or factory)
- **Controls** (`ui/controls`) — atomic elements (`Link`, `Button`, `Label`, `Dropdown`, `TextField`, …) built with `LocatorSpec`.

Registered modules (via `TestContext.moduleRegistry`) include `PageHeader`, `HeaderNav`, `AdministrationHeader`, `TabsList`, `UserFilter`, `SearchContainer`, `Paginator`, `UsersTable`, and `BaseDialog`.

### Resolving modules from TestContext

```typescript
// Top-level (under body)
testContext.getModule('PageHeader')
testContext.getModule('HeaderNav', 'Main', 0)           // optional name + 0-based index
testContext.getModule('BaseDialog', 'Add User')

// Nested (child under parent.root, uses nestedLocatorSpec)
testContext.getModuleWithParent(
  testContext.getModule('PageHeader'),
  'HeaderNav',
  'Main',
  1,
)
```

Then interact:

```typescript
await testContext
  .getModuleWithParent(testContext.getModule('PageHeader'), 'HeaderNav')
  .getControl('link', 'headerLink', 'Admin')
  .click()
```

UI specs import `{ test }` from `support/fixtures` to get `testContext`.

## API usage

Same endpoints and SSO login as `cursor_test` / `cursor-automation`.

| Client | Role |
|---|---|
| `ProjectApi` | Projects list / lookup |
| `TestCaseApi` | Get / update / version bump (Duplicate Analyzer apply) |
| `UserApi` | Create, filter, deactivate users (UI seeds / cleanup) |

Sample: `tests/api/projects.spec.ts` — calls `ProjectApi` with lazy Admin SSO via `ApiAuthContext`.

`TestCaseApi` supports get / update / version bump for Duplicate Analyzer apply (`GET/PUT /api/v1/testcases`, `PUT …/version`).

```typescript
import { ProjectApi } from './api/ProjectApi';
import { TestCaseApi } from './api/TestCaseApi';
import { UserApi } from './api/UserApi';

const projects = await ProjectApi.getActiveProjectsList();
const tc = await TestCaseApi.getTestCaseById(id, projectId);
const user = await UserApi.addUser(entity);
```

### Config overrides

| Setting | Env var | Default |
|---|---|---|
| API base URL | `API_BASE_URL` | `https://api.example.test` |
| App base URL | `BASE_URL` | `https://app.example.test` |
| Auth server | `AUTH_SERVER_URL` | `https://auth.example.test` |
| Admin email | `ADMIN_EMAIL` | `admin@example.test` |
| Admin password | `ADMIN_PASSWORD` | (empty) |
| Headless | `HEADED=true` to disable | from `config.properties` |