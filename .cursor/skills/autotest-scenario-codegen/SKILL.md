---
name: autotest-scenario-codegen
description: >-
  Autotest Scenario Codegen: reads a duplicate-analyzer .deduped.json (scenarios)
  and optionally a matching autotest-gap-analyzer .inventory.json (usage refs +
  cleanup APIs), plans Playwright specs under tests/ui or tests/api from
  folderPath, then after user approval writes/patches only test files (no new
  pages/modules/APIs).   Feature-scoped project + runtime [RANDOM_POSTFIX]
  (unique per run), sequential beforeAll/afterAll cleanup in OpenAPI
  reverse-dependency order (not Playwright mode:serial — that skips on fail),
  runtime token resolution, [FROM_SYSTEM] approval.
  Use when the user asks to generate autotests, scenario specs, or codegen tests
  from deduped/inventory JSON.
disable-model-invocation: true
---

# Autotest Scenario Codegen

## Goal

Generate **final Playwright autotests** from normalized/deduped scenarios.
Use inventory `usedBy.refs` (when present) to call existing `ui/` / `api/` /
`config/` / `support/` symbols. **Do not** create pages, modules, controls,
APIs, or entities — only `tests/**/*.spec.ts`.

## Required input

| Input | Required | Producer | Postfix |
|-------|----------|----------|---------|
| Scenarios bundle | **Yes** | `duplicate-analyzer` | `.deduped.json` |
| Gap inventory | **No** | `autotest-gap-analyzer` | `.inventory.json` |

Prefer passing both. Inventory supplies step-level `use` call sites (schema 1.1.0).

### Resolve filenames

Same rules as sibling skills: leading `ddMMyyyy_` → reports date folder.

| Kind | Root |
|------|------|
| Deduped | `.cursor/skills/duplicate-analyzer/reports/<ddMMyyyy>/` |
| Inventory | `.cursor/skills/autotest-gap-analyzer/reports/<ddMMyyyy>/` |

1. Absolute/relative path that exists → use it.
2. Else parse leading `ddMMyyyy` from basename → that reports subfolder.
3. Append `.deduped.json` / `.inventory.json` if postfix missing.
4. Missing path → stop and ask. Do **not** scan other date folders or skills.

If inventory is omitted, resolve call sites by scanning `ui/`, `api/`, `config/`,
`support/` against scenario phrases (weaker). If any required symbol is absent →
**Blocked** (same as Missing inventory).

## Modes

| Mode | When | Allowed |
|------|------|---------|
| **Analyze** | Default | Parse inputs; map paths; plan tests; write `{stem}.codegen.md`; no `tests/` writes |
| **Apply** | User **approve**s | Create/patch checked specs only; write `{stem}.codegen.applied.md` |

## Checklist — Analyze

```
- [ ] 1. Parse deduped JSON; non-empty scenarios; note bundle/scenario folderPath
- [ ] 2. Load inventory if provided; if any item status is missing|partial (including
        purpose=cleanup) → Block codegen (list symbols); do not plan Apply for those gaps
- [ ] 3. Classify each scenario: ui (any UI step) → tests/ui; api-only → tests/api
- [ ] 4. Map folderPath → output path per [codegen-rules.md](codegen-rules.md)
- [ ] 5. Decide feature project: create DLUM…_${featurePostfix} (runtime postfix) unless
        scenario needs own/existing/no project
- [ ] 6. Collect [FROM_SYSTEM: …] tokens → ask user; plan runtime helpers including
        `randomPostfix()` for `[RANDOM_POSTFIX]` (unique per run) + date/weekday/auto-number
- [ ] 7. For each scenario: map preconditions/steps → existing symbols via inventory refs or repo scan
- [ ] 7b. Chrome module matrix + search/sort honesty ([codegen-rules.md](codegen-rules.md)) —
        wrong header / exact-vs-contains / unverified sort click1 → Blocked or honest note
- [ ] 8. Plan afterAll cleanup: inventory cleanupOrder + OpenAPI relation walk (children → parents);
        same Gate-3 spirit as normalize-testtrack-scenario
- [ ] 9. Write reports/<ddMMyyyy>/{stem}.codegen.md per [report-template.md](report-template.md)
- [ ] 10. Chat: report path + file targets + blocked + cleanup order; wait for approve
```

## Checklist — Apply

```
- [ ] 1. Read approved report; only checked, non-blocked scenarios/files
- [ ] 2. Ensure [FROM_SYSTEM: …] values were supplied; else skip those scenarios as Blocked
- [ ] 3. Create or append tests/**/*.spec.ts (sequential describe without mode:serial, beforeAll/afterAll)
- [ ] 3b. Static self-check: chrome modules, seed via upsert APIs only, no assumed exact search /
        assumed click1=asc without plan note or live verify
- [ ] 4. afterAll: delete/deactivate/archive in reverse dependency order per codegen-rules
- [ ] 5. Do not add ui/ api/ config/ support/ symbols
- [ ] 6. Write {stem}.codegen.applied.md; chat summary
```

## Reports date folder (source stem — not today)

Write under `reports/<ddMMyyyy>/` where `ddMMyyyy` is the **leading date from the
deduped source stem**, not today’s calendar date.

## Output paths (skill reports)

`.cursor/skills/autotest-scenario-codegen/reports/<ddMMyyyy>/{stem}.codegen.md`  
`.cursor/skills/autotest-scenario-codegen/reports/<ddMMyyyy>/{stem}.codegen.applied.md`

**Stem:** deduped basename without `.json`/`.md`, strip trailing `.deduped` /
`.inventory` / `.implement` / `.applied` / `.codegen` (repeat). Keep upstream
timestamp. Do **not** prepend a new `ddMMyyyy_HHmm_`.

## Generated test paths (Apply)

From `folderPath` (bundle or `source.folderPath`):

`Domain Level > User Management > View all users`

→ `tests/ui/domainLevel/userManagement/viewAllUsers.spec.ts`

Rules: [codegen-rules.md](codegen-rules.md) **Path mapping**.  
If the file exists → **append** new `test(...)` entries (and shared hooks if missing).

## Approve

**Approve** = write checked, non-blocked scenarios. User may uncheck rows, supply
`[FROM_SYSTEM: …]` values, or override paths before approve.

## Hard rules for generated specs

See [codegen-rules.md](codegen-rules.md) **Chrome module matrix**, **Search / sort
honesty**, **Seed helpers**, and **Lessons learned** — seed required user fields;
no `count()`+`nth(i)` grid loops; prefer BaseTable expects after `searchColumn`;
call upsert `add*` APIs only.

## Do not

- Create or patch `ui/`, `api/`, `config/`, `support/` (except reading them)
- Generate tests when inventory reports Missing/Partial (block; send user to gap-implementer)
- Invent API endpoints or locators
- Assert user name on `PageHeader` when ui-map places it on `User Details header`
- Codegen “exact match” asserts when live/ui-map only support contains — Blocked or honest site note
- Hardcode first sort click as ascending without live verify or “order TBD for fixer”
- Resolve `[FROM_SYSTEM: …]` by inventing sample data
- Mutate TestTrack cases/MCP
- Write bare `{stem}.md` without `.codegen`
- Run tests in parallel inside a generated feature file
- Use `test.describe.configure({ mode: 'serial' })` (skips remaining tests after first failure)

## References

- [codegen-rules.md](codegen-rules.md)
- [report-template.md](report-template.md)
- [../autotest-gap-analyzer/inventory-schema.json](../autotest-gap-analyzer/inventory-schema.json) — schema **1.2.0** (`purpose`, `cleanupOrder`)
- [../normalize-testtrack-scenario/SKILL.md](../normalize-testtrack-scenario/SKILL.md) — tokens + Gate 3 relation walk
- [../normalize-testtrack-scenario/openapi-notes.md](../normalize-testtrack-scenario/openapi-notes.md)
- [../autotest-gap-implementer/SKILL.md](../autotest-gap-implementer/SKILL.md) — fill Missing (including cleanup APIs) first
