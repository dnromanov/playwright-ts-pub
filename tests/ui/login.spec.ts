import { getUserByRole } from '../../config/TestUsers';
import { test } from '../../support/fixtures';

test('Log in and verify user is on the projects page', async ({ testContext }) => {
  const admin = getUserByRole('Admin');
  testContext.currentUser = admin;

  await testContext.loginPage.open();
  await testContext.loginPage.logIn(admin);
  await testContext.projectPage.expectToBeOnPage();
});
