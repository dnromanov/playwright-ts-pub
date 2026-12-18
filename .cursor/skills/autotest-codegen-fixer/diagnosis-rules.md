# Diagnosis rules — codegen fixer

Apply on every Fix loop.

## Failure classification

| Class | Evidence | Action |
|-------|----------|--------|
| `automation_bug` | Wrong wait/locator/module; race; helper bug; seed reuse failure | Fix immediately in `tests/` and/or `ui/` `api/` `support/` |
| `site_alignment` | Live UI/API contradicts coded expect; scenario intent still achievable | Propose in `.fixer.md`; Apply only after **approve** |
| `product_defect` | Live behaviour breaks scenario logic (cannot preserve intent) | Block; report; do not weaken the test to pass |
| `blocked` | Missing auth, env, inventory gap, unknown API | Stop that item; ask user or point to gap-implementer |

## Static review (before or with first run)

Scan the generated spec and call sites for:

1. **Non-retrying asserts** — `expect(await table.rowCount()).toBe(n)` → `expectRowCount` / `toHaveCount`
2. **Paginator/search/sort/filter without list reload wait** — use `selectRowsPerPage`, `runWithListReload`, `searchColumn`, `sortByColumn`, `clearFilters(url)`
3. **Wrong chrome module** — user name on details ≠ `PageHeader` (`app-header`); use `UserDetailsHeader` / ui-map module
4. **Literal role/label case** — assert what the grid shows (`LEAD` vs `Lead`) after verifying live UI
5. **Sort collation** — default name order may ignore whitespace; match app, don’t force naive `localeCompare` only
6. **Sort click order** — verify live first/second click direction; still cover asc and desc if scenario requires both
7. **Shared mutable seed** — idempotent `addUser` / project reuse when names collide (`PROJECT_NAME_IS_USED`)
8. **Greenwash smell** — removed expects, overly broad regex, empty try/catch, skipped tests

## Run / logs

1. Run the smallest set: `npx playwright test <spec> --project=ui` (or `api`)
2. Read `test-results/**/error-context.md`, list reporter output, traces if needed
3. Re-run only failed titles with `-g` after each fix batch

## Live UI (Playwright MCP)

Use only when classification needs live proof of site behaviour or an unmapped control:

1. Prefer ui-map + existing `ui/` first
2. Snapshot the **unknown** control/state only
3. Record in the fixer report: URL, what was observed, how expects change (site_alignment)

## Site-alignment transform rules

Keep **scenario logic**; change **wiring/expects** to the site:

| Scenario intent | Allowed transform | Forbidden |
|-----------------|-------------------|-----------|
| Sort both directions | Map click1/click2 to actual desc/asc order | Drop one direction |
| Clear filter → default sort | Match real collation / default column | Remove sort assert |
| Show project role on details | Expect `LEAD` if UI shows `LEAD` | Remove role assert |
| Open user details → see name | Assert on correct header module | Assert nothing / wrong page |

## Prefer base-class fixes

If several specs need the same wait/sort/assert helper, fix `BaseTable` /
`Paginator` / `BaseControl` (etc.), not only the one generated file.
