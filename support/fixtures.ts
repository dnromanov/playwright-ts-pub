import { test as base } from '@playwright/test';
import { ApiAuthContext } from '../api/auth/ApiAuthContext';
import { TestContext } from './TestContext';

type Fixtures = {
  testContext: TestContext;
};

export const test = base.extend<Fixtures>({
  testContext: async ({ page }, use) => {
    await use(new TestContext(page));
  },
});

export { expect } from '@playwright/test';

test.afterEach(async () => {
  ApiAuthContext.clear();
});
