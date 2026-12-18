# Post-Apply locator smoke

Run **after** TypeScript Apply writes, **before** treating Apply as successful.
Goal: catch wrong module roots / control locators without running full scenario specs.

## When required

Apply created or changed any of:

- `static locatorSpec` / module root
- Key controls used by upcoming codegen (filter tabs, search overlay, table root, page header modules)
- `TestContext` registry entries for those modules

Skip only when Apply touched **API-only** symbols with no UI.

## Procedure

1. Login with existing `LoginPage.logIn` + Admin (`TestUsers` / `TestConfig`).
2. Navigate to the page that hosts each new/changed module (ui-map navigation).
3. For each symbol, assert **one** of:
   - module root `expect(locator).toBeVisible()` within `actionTimeout`, or
   - `expect(await locator.count()).toBeGreaterThan(0)` for always-present chrome
4. Prefer Playwright MCP `browser_evaluate` / snapshot of the **control only**, or a
   one-off script using the same page objects just written.
5. Record pass/fail in `{stem}.implement.applied.md` → **Locator smoke** table.
6. On fail: do **not** silently ship; fix locator in the same Apply, or mark follow-up
   Blocked and tell the user.

## Sketch (optional local script)

Not required to commit a permanent test. If useful, a throwaway script:

```typescript
// tmp-implement-smoke.ts — delete after Apply
import { chromium } from '@playwright/test';
import { getUserByRole } from '../../config/TestUsers';
import { LoginPage } from '../../ui/pages/LoginPage';
import { UsersListPage } from '../../ui/pages/UsersListPage';
import { UserFilter } from '../../ui/modules/UserFilter';
// … import modules Apply just wrote

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(getUserByRole('Admin'));
  const users = new UsersListPage(page);
  await users.open();
  const filter = new UserFilter(page.locator('body'), UserFilter.locatorSpec());
  await filter.root.waitFor({ state: 'visible' });
  // assert each new locatorSpec / key control
  await browser.close();
}

main();
```

Replace imports with the symbols from this Apply. Do not leave `tmp-implement-smoke.ts`
in the repo after the run.

## Do not

- Re-run the full View users / feature suite as “smoke” (that is codegen-fixer)
- Treat a full-page MCP snapshot as proof without checking the new selector
- Invent navigation; use ui-map + existing page `open()` helpers
