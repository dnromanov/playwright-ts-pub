# OpenAPI / API field notes

Durable answers about TestTrack API fields, relations, and create modes.
The normalize skill reads this **before** treating OpenAPI `required[]` as absolute.
When the user explains a field during a blocked scenario, **append** a note here so the question is not repeated.

## How to use

1. Prefer notes in this file over OpenAPI `required[]` when they conflict.
2. Prefer working repo clients (`api/`) and API Playwright tests over both when they show a successful create shape.
3. If a field meaning is still unknown → block that scenario, ask the user, then add a note below.

## Field notes

### `copyTestScopeId` (create / copy test scope)

- **Operation:** `POST /api/v1/testscopes` (body may appear as `TestScopeCopyDto` in OpenAPI).
- **Meaning:** Id of another test scope used as the **copy source** for a new scope.
- **Required?** **No** — optional despite OpenAPI sometimes listing it under `required`.
- **Modes:**
  - **Empty create:** omit `copyTestScopeId`.
  - **Copy create:** set `copyTestScopeId` to the source scope id.
- **If source asks for a copy but names no source and none exist:** create an empty source scope first (scenario prefix + stable name / `[RANDOM_POSTFIX]` per skill rules), then create the copy with that id.

### `testCases` (create test run)

- **Operation:** `POST /api/v1/testrun`.
- **Required?** **No** (optional in OpenAPI).
- **Normalize:** do not seed folder/case solely to create a test run unless another assert needs cases. Create run needs `projectId`, `releaseInfoDto`, and `testScopeInfoDto`.

### `jiraUserInfoDto` / configure Jira user (`PUT /api/v1/project/{id}/jira-user`)

- **Created with the project:** a jira-user row is created automatically when a project is created. It is exposed on project details as `jiraUserInfoDto` (`id`, `email`, `jiraBaseUrl`, `isEnabled`).
- **Read id:** `GET /api/v1/project/{id}` → use `jiraUserInfoDto.id` as `JiraUserDto.id` when calling configure.
- **Configure:** `PUT /api/v1/project/{id}/jira-user` with body `JiraUserDto` (`id` from project details, `projectId`, `jiraBaseUrl`, `email`, `apiToken`, `isEnabled`).
- **Validate:** `GET /api/v1/project/{id}/jira-user/validate`.
- **Normalize values:** use real credentials only — `[FROM_SYSTEM: bug tracker URL]`, `[FROM_SYSTEM: Jira email address]`, `[FROM_SYSTEM: Jira Cloud API token]`.
- **Overview link vs Settings URL:** the Project Overview `'Bug Tracker'` link is the project **bug tracker link** (`associatedBugTrackingSystemLink`), set on project create or edited later on the Settings experience — **not** on the `'Edit Project'` dialog (that field is disabled). Settings Jira integration fields live on the `'Settings module' tile with 'Bug Tracker Configuration' name` on `'Settings general'`.

### Project templates (`PUT /api/v1/project/templates`, Settings `'Available Templates'` / `'Default Template'`)

- **List for Settings:** `GET /api/v1/templates/all/settings?projectId={id}` returns templates with `hasTestCases`, `hasTestCasesInProject`, `isDefault`.
- **Assignment:** selecting values in `'Available Templates'` (multi-select) is the project assignment; `'Default Template'` is single-select among assigned. Persist with `'Save'` on `'Settings header'`.
- **Live UI:** an option that is selected and has `hasTestCasesInProject=true` is **disabled** (`p-disabled`) — `Deselect` does not clear it; **no** validation toast/message. Deselect of other selected templates (no cases in project) works by toggling the option.

### User create / update (`POST` / `PUT /api/v1/user`)

- Body must include `username` (required; API 400 if null/empty), `status` (`ACTIVE` | `INACTIVE` | `INVITED`), and `type`: `INTERNAL` | `EXTERNAL` | `DEFAULT`.
- Autotest seeds default to `status: ACTIVE`, `type: INTERNAL`, `isExternal: false`, `userProjects: []`; seeds set `username` to the email when not specified otherwise.
- Omitting `status` or `type` has returned HTTP **500** on autotest env (not a clear 400).
- Swagger placeholder `email: "string"` also returns HTTP 500; use a real unique email/username value.

### User delete (`DELETE /api/v1/user/{id}`)

- OpenAPI: `Delete user by id` — path param `id` only; no body.
- **Works** when the user was never run through `POST /api/v1/user/{id}/deactivate` (including users created with `status: INACTIVE`).
- **Fails HTTP 500** after `POST …/deactivate`, even if `POST …/activate` succeeds afterward.
- For inactive seeds that must still be hard-deleted: create with `status: 'INACTIVE'` — do **not** create ACTIVE then deactivate.
- Cleanup order: `DELETE …/unassign-all-projects` → `DELETE /api/v1/user/{id}` (while still deletable).
