import { expect, Locator } from '@playwright/test';
import { UserApi } from '../../../../../api/UserApi';
import { UserEntity, UserRole, UserStatus } from '../../../../../api/entity/UserEntity';
import { TestConfig } from '../../../../../config/TestConfig';
import { getUserByRole } from '../../../../../config/TestUsers';
import { test } from '../../../../../support/fixtures';
import { AdministrationHeader } from '../../../../../ui/modules/AdministrationHeader';
import { Paginator } from '../../../../../ui/modules/Paginator';
import { TabsList } from '../../../../../ui/modules/TabsList';
import { UserFilter } from '../../../../../ui/modules/UserFilter';
import { UsersTable } from '../../../../../ui/modules/tables/UsersTable';
import { PageHeader } from '../../../../../ui/modules/PageHeader';
import { TestContext } from '../../../../../support/TestContext';

const actionTimeout = TestConfig.getTimeoutMs();

const createdUserIds: Array<string | number> = [];

type SeedSpec = {
  name: string;
  email: string;
  role?: UserRole;
  status?: UserStatus;
};

async function seedUser(spec: SeedSpec): Promise<UserEntity> {
  const entity = Object.assign(new UserEntity(), {
    name: spec.name,
    email: spec.email,
    username: spec.email,
    password: 'Autotest1!',
    role: spec.role ?? 'USER',
    status: spec.status ?? 'ACTIVE',
    type: 'INTERNAL' as const,
    isExternal: false,
    userProjects: [],
  });
  const created = await UserApi.addUser(entity);
  expect(created.id, `seeded user id for ${spec.email}`).toBeTruthy();
  createdUserIds.push(created.id!);
  return created;
}

async function seedUsers(specs: SeedSpec[]): Promise<void> {
  for (const spec of specs) {
    await seedUser(spec);
  }
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

async function loginAsAdmin(ctx: TestContext): Promise<void> {
  const admin = getUserByRole('Admin');
  ctx.currentUser = admin;
  await ctx.loginPage.open();
  await ctx.loginPage.logIn(admin);
  // Wait until SSO finishes (no ?code=) and we land on an app route.
  await ctx.page.waitForURL(
    (url) =>
      !url.searchParams.has('code') &&
      (url.pathname.includes('/projects') || url.pathname.includes('/admin')),
    { timeout: 60_000 },
  );
}

function usersTable(ctx: TestContext): UsersTable {
  return ctx.getModule('UsersTable') as UsersTable;
}

function userFilter(ctx: TestContext): UserFilter {
  return ctx.getModule('UserFilter') as UserFilter;
}

function paginator(ctx: TestContext): Paginator {
  return ctx.getModule('Paginator') as Paginator;
}

function pageHeader(ctx: TestContext): PageHeader {
  return ctx.getModule('PageHeader') as PageHeader;
}

function tabsList(ctx: TestContext): TabsList {
  return ctx.getModule('TabsList') as TabsList;
}

function administrationHeader(ctx: TestContext): AdministrationHeader {
  return ctx.getModule('AdministrationHeader') as AdministrationHeader;
}

async function columnIndex(table: UsersTable, columnName: string): Promise<number> {
  const headers = (
    await table.root.locator('thead th span.headers').allTextContents()
  ).map((h) => h.trim().replace(/\s+/g, ' '));
  const index = headers.findIndex(
    (h) => h.toLowerCase() === columnName.trim().toLowerCase(),
  );
  expect(index, `column "${columnName}" in [${headers.join(', ')}]`).toBeGreaterThanOrEqual(
    0,
  );
  return index;
}

async function expectColumnContains(
  table: UsersTable,
  columnName: string,
  substring: string,
): Promise<void> {
  const index = await columnIndex(table, columnName);
  await expect(async () => {
    const texts = (
      await table.bodyRows().locator(`td:nth-child(${index + 1})`).allTextContents()
    ).map((t) => t.trim());
    expect(texts.length).toBeGreaterThan(0);
    for (const text of texts) {
      expect(text, `cell "${text}"`).toContain(substring);
    }
  }).toPass({ timeout: actionTimeout });
}

async function expectColumnEquals(
  table: UsersTable,
  columnName: string,
  value: string,
): Promise<void> {
  const index = await columnIndex(table, columnName);
  await expect(async () => {
    const texts = (
      await table.bodyRows().locator(`td:nth-child(${index + 1})`).allTextContents()
    ).map((t) => t.trim());
    expect(texts.length).toBeGreaterThan(0);
    for (const text of texts) {
      expect(text).toBe(value);
    }
  }).toPass({ timeout: actionTimeout });
}

async function expectRowAbsent(
  table: UsersTable,
  name: string,
  email?: string,
): Promise<void> {
  let row: Locator = await table.rowByCell('User name', name);
  if (email) {
    const index = await columnIndex(table, 'Email');
    row = row.filter({
      has: table.root.page().locator(`td:nth-child(${index + 1})`, {
        hasText: new RegExp(
          `^\\s*${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`,
        ),
      }),
    });
  }
  await expect(row).toHaveCount(0);
}

async function withUserListReload(
  page: TestContext['page'],
  action: () => Promise<void>,
): Promise<void> {
  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().includes('/api/v1/user/all') && response.ok(),
    { timeout: 60_000 },
  );
  await action();
  await responsePromise;
}

test.describe('View users', () => {
  test.afterAll(async () => {
    const uniqueIds = [...new Set(createdUserIds)];
    for (const id of uniqueIds) {
      try {
        await UserApi.unassignAllProjects(id);
      } catch (error) {
        console.warn(`unassignAllProjects(${id}) failed:`, error);
      }
      try {
        await UserApi.deleteUser(id);
      } catch (error) {
        console.warn(`deleteUser(${id}) failed:`, error);
      }
    }
  });

  test('T1_Active Users Tab Is Selected by Default', async ({ testContext }) => {
    await seedUsers([
      {
        name: 'T1AUTISBD_Active Ann',
        email: 't1autisbd.active.ann@example.com',
        status: 'ACTIVE',
      },
      {
        name: 'T1AUTISBD_Active Ben',
        email: 't1autisbd.active.ben@example.com',
        status: 'ACTIVE',
      },
      {
        name: 'T1AUTISBD_Active Cam',
        email: 't1autisbd.active.cam@example.com',
        status: 'ACTIVE',
      },
      {
        name: 'T1AUTISBD_Inactive Dan',
        email: 't1autisbd.inactive.dan@example.com',
        status: 'INACTIVE',
      },
      {
        name: 'T1AUTISBD_Invited Gus',
        email: 't1autisbd.invited.gus@example.com',
        status: 'INVITED',
      },
    ]);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();

    const table = usersTable(testContext);
    await table.searchColumn('User name', 'T1AUTISBD');
    await expectColumnContains(table, 'User name', 'T1AUTISBD');

    const filter = userFilter(testContext);
    await filter.expectSelected('Active');
    await table.expectRowsListed([
      {
        'User name': 'T1AUTISBD_Active Ann',
        Email: 't1autisbd.active.ann@example.com',
      },
      {
        'User name': 'T1AUTISBD_Active Ben',
        Email: 't1autisbd.active.ben@example.com',
      },
      {
        'User name': 'T1AUTISBD_Active Cam',
        Email: 't1autisbd.active.cam@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T1AUTISBD_Inactive Dan',
      't1autisbd.inactive.dan@example.com',
    );
    await expectRowAbsent(
      table,
      'T1AUTISBD_Invited Gus',
      't1autisbd.invited.gus@example.com',
    );
  });

  test('T2_Admin Can Access Users List from Administration Panel', async ({
    testContext,
  }) => {
    await seedUsers([
      {
        name: 'T2ACAULFAP_List Ann',
        email: 't2acaulfap.list.ann@example.com',
      },
      {
        name: 'T2ACAULFAP_List Ben',
        email: 't2acaulfap.list.ben@example.com',
      },
      {
        name: 'T2ACAULFAP_List Cam',
        email: 't2acaulfap.list.cam@example.com',
      },
    ]);

    await loginAsAdmin(testContext);
    await testContext.projectPage.open();

    await pageHeader(testContext).headerTabLink('Administration').click();
    await tabsList(testContext).expectVisible();

    await tabsList(testContext).usersLabel.click();
    await testContext.usersListPage.expectToBeOnPage();
    await administrationHeader(testContext).pageTitleLabel.expectValue(
      'Administration',
    );
    const table = usersTable(testContext);
    await table.expectVisible();
    await expect(
      table.columnHeader('User name').locator('app-table-filters i.ic-search'),
    ).toBeVisible();
    await expect(
      table.columnHeader('Email').locator('app-table-filters i.ic-search'),
    ).toBeVisible();

    await table.searchColumn('User name', 'T2ACAULFAP');
    await expectColumnContains(table, 'User name', 'T2ACAULFAP');
    await table.expectRowsListed([
      {
        'User name': 'T2ACAULFAP_List Ann',
        Email: 't2acaulfap.list.ann@example.com',
      },
      {
        'User name': 'T2ACAULFAP_List Ben',
        Email: 't2acaulfap.list.ben@example.com',
      },
      {
        'User name': 'T2ACAULFAP_List Cam',
        Email: 't2acaulfap.list.cam@example.com',
      },
    ]);
  });

  test('T3_Apply Multiple Filters (Name and Email) with AND Logic', async ({
    testContext,
  }) => {
    await seedUsers([
      {
        name: 'T3AMFNAEWAL_John Doe',
        email: 't3amfnaewal.johndoe@example.com',
      },
      {
        name: 'T3AMFNAEWAL_John Dover',
        email: 't3amfnaewal.johndoe.dover@example.com',
      },
      {
        name: 'T3AMFNAEWAL_Johnny Doe',
        email: 't3amfnaewal.johndoe.jr@example.com',
      },
      {
        name: 'T3AMFNAEWAL_John Smith',
        email: 't3amfnaewal.john.smith@example.com',
      },
      {
        name: 'T3AMFNAEWAL_Jane Doe',
        email: 't3amfnaewal.jane.doe@example.com',
      },
    ]);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);

    await table.searchColumn('User name', 'John');
    await expectColumnContains(table, 'User name', 'John');
    await table.expectRowsListed([
      {
        'User name': 'T3AMFNAEWAL_John Doe',
        Email: 't3amfnaewal.johndoe@example.com',
      },
      {
        'User name': 'T3AMFNAEWAL_John Dover',
        Email: 't3amfnaewal.johndoe.dover@example.com',
      },
      {
        'User name': 'T3AMFNAEWAL_Johnny Doe',
        Email: 't3amfnaewal.johndoe.jr@example.com',
      },
      {
        'User name': 'T3AMFNAEWAL_John Smith',
        Email: 't3amfnaewal.john.smith@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T3AMFNAEWAL_Jane Doe',
      't3amfnaewal.jane.doe@example.com',
    );

    await table.searchColumn('Email', 'johndoe');
    await expectColumnContains(table, 'User name', 'John');
    await expectColumnContains(table, 'Email', 'johndoe');
    await table.expectRowsListed([
      {
        'User name': 'T3AMFNAEWAL_John Doe',
        Email: 't3amfnaewal.johndoe@example.com',
      },
      {
        'User name': 'T3AMFNAEWAL_John Dover',
        Email: 't3amfnaewal.johndoe.dover@example.com',
      },
      {
        'User name': 'T3AMFNAEWAL_Johnny Doe',
        Email: 't3amfnaewal.johndoe.jr@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T3AMFNAEWAL_John Smith',
      't3amfnaewal.john.smith@example.com',
    );
    await expectRowAbsent(
      table,
      'T3AMFNAEWAL_Jane Doe',
      't3amfnaewal.jane.doe@example.com',
    );
  });

  test('T4_Change Number of Items Per Page', async ({ testContext }) => {
    const specs: SeedSpec[] = [];
    for (let i = 1; i <= 51; i++) {
      specs.push({
        name: `T4CNOIPP_Page User ${pad2(i)}`,
        email: `t4cnoipp.page${pad2(i)}@example.com`,
      });
    }
    await seedUsers(specs);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);
    const pager = paginator(testContext);

    await table.searchColumn('User name', 'T4CNOIPP_Page');
    await expectColumnContains(table, 'User name', 'T4CNOIPP_Page');

    await pager.selectRowsPerPage('10');
    await pager.rowsPerPageDropdown.expectValue('10');
    await table.expectRowCount(10);
    await table.expectRowsListed(
      Array.from({ length: 10 }, (_, i) => ({
        'User name': `T4CNOIPP_Page User ${pad2(i + 1)}`,
        Email: `t4cnoipp.page${pad2(i + 1)}@example.com`,
      })),
    );
    await expectRowAbsent(
      table,
      'T4CNOIPP_Page User 11',
      't4cnoipp.page11@example.com',
    );

    await pager.selectRowsPerPage('50');
    await pager.rowsPerPageDropdown.expectValue('50');
    await table.expectRowCount(50);
    await table.expectRowsListed(
      Array.from({ length: 50 }, (_, i) => ({
        'User name': `T4CNOIPP_Page User ${pad2(i + 1)}`,
        Email: `t4cnoipp.page${pad2(i + 1)}@example.com`,
      })),
    );
    await expectRowAbsent(
      table,
      'T4CNOIPP_Page User 51',
      't4cnoipp.page51@example.com',
    );
  });

  test('T5_Clear Filters Resets the Grid to Default State', async ({
    testContext,
  }) => {
    await seedUsers([
      {
        name: 'T5CFRTGDS_FilterReset Ann',
        email: 't5cfrtgds.filterreset.ann@example.com',
      },
      {
        name: 'T5CFRTGDS_FilterReset Anna',
        email: 't5cfrtgds.filterreset.anna@example.com',
      },
      {
        name: 'T5CFRTGDS_FilterReset Anne',
        email: 't5cfrtgds.filterreset.anne@example.com',
      },
      {
        name: 'T5CFRTGDS_Jane Distractor',
        email: 't5cfrtgds.jane.distractor@example.com',
      },
    ]);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);
    const filter = userFilter(testContext);
    const pager = paginator(testContext);

    await table.searchColumn('User name', 'FilterReset');
    await expectColumnContains(table, 'User name', 'FilterReset');
    await table.expectRowsListed([
      {
        'User name': 'T5CFRTGDS_FilterReset Ann',
        Email: 't5cfrtgds.filterreset.ann@example.com',
      },
      {
        'User name': 'T5CFRTGDS_FilterReset Anna',
        Email: 't5cfrtgds.filterreset.anna@example.com',
      },
      {
        'User name': 'T5CFRTGDS_FilterReset Anne',
        Email: 't5cfrtgds.filterreset.anne@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T5CFRTGDS_Jane Distractor',
      't5cfrtgds.jane.distractor@example.com',
    );

    await table.searchColumn('Email', 'filterreset.ann');
    await expectColumnContains(table, 'User name', 'FilterReset');
    await expectColumnContains(table, 'Email', 'filterreset.ann');

    // Clear Filter may not always hit /user/all — assert UI defaults instead.
    // Do not expectColumnOrder on the unfiltered first page: site collation ≠
    // JS localeCompare and the page mixes unrelated users. Prove ascending on
    // the known T5 seed set after re-search (defaults still Active + RPP 20).
    await filter.clearFilterButton.click();
    await filter.expectSelected('Active');
    await pager.rowsPerPageDropdown.expectValue('20');

    await table.searchColumn('User name', 'T5CFRTGDS');
    await expectColumnContains(table, 'User name', 'T5CFRTGDS');
    await table.expectColumnOrder('User name', 'asc');
    await table.expectRowsListed([
      {
        'User name': 'T5CFRTGDS_FilterReset Ann',
        Email: 't5cfrtgds.filterreset.ann@example.com',
      },
      {
        'User name': 'T5CFRTGDS_FilterReset Anna',
        Email: 't5cfrtgds.filterreset.anna@example.com',
      },
      {
        'User name': 'T5CFRTGDS_FilterReset Anne',
        Email: 't5cfrtgds.filterreset.anne@example.com',
      },
      {
        'User name': 'T5CFRTGDS_Jane Distractor',
        Email: 't5cfrtgds.jane.distractor@example.com',
      },
    ]);
  });

  test('T6_Default Sorting by Name Ascending', async ({ testContext }) => {
    await seedUsers([
      { name: 'T6DSBNA_Alice Sort', email: 't6dsbna.alice@example.com' },
      { name: 'T6DSBNA_Carol Sort', email: 't6dsbna.carol@example.com' },
      { name: 'T6DSBNA_Bob Sort', email: 't6dsbna.bob@example.com' },
    ]);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);

    await table.searchColumn('User name', 'T6DSBNA');
    await expectColumnContains(table, 'User name', 'T6DSBNA');
    await table.expectColumnOrder('User name', 'asc');
    await table.expectRowsListed([
      { 'User name': 'T6DSBNA_Alice Sort', Email: 't6dsbna.alice@example.com' },
      { 'User name': 'T6DSBNA_Bob Sort', Email: 't6dsbna.bob@example.com' },
      { 'User name': 'T6DSBNA_Carol Sort', Email: 't6dsbna.carol@example.com' },
    ]);
  });

  test('T7_Pagination Displays 20 Items by Default', async ({ testContext }) => {
    const specs: SeedSpec[] = [];
    for (let i = 1; i <= 21; i++) {
      specs.push({
        name: `T7PD20IBD_Page User ${pad2(i)}`,
        email: `t7pd20ibd.page${pad2(i)}@example.com`,
      });
    }
    await seedUsers(specs);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);
    const pager = paginator(testContext);

    await table.searchColumn('User name', 'T7PD20IBD_Page');
    await expectColumnContains(table, 'User name', 'T7PD20IBD_Page');
    await pager.rowsPerPageDropdown.expectValue('20');
    await table.expectRowCount(20);
    await table.expectRowsListed(
      Array.from({ length: 20 }, (_, i) => ({
        'User name': `T7PD20IBD_Page User ${pad2(i + 1)}`,
        Email: `t7pd20ibd.page${pad2(i + 1)}@example.com`,
      })),
    );
    await expectRowAbsent(
      table,
      'T7PD20IBD_Page User 21',
      't7pd20ibd.page21@example.com',
    );
  });

  test('T8_Pagination Navigation Works Correctly', async ({ testContext }) => {
    const specs: SeedSpec[] = [];
    for (let i = 1; i <= 21; i++) {
      specs.push({
        name: `T8PNWC_Page User ${pad2(i)}`,
        email: `t8pnwc.page${pad2(i)}@example.com`,
      });
    }
    await seedUsers(specs);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);
    const pager = paginator(testContext);

    await table.searchColumn('User name', 'T8PNWC_Page');
    await expectColumnContains(table, 'User name', 'T8PNWC_Page');
    await table.expectRowsListed(
      Array.from({ length: 20 }, (_, i) => ({
        'User name': `T8PNWC_Page User ${pad2(i + 1)}`,
        Email: `t8pnwc.page${pad2(i + 1)}@example.com`,
      })),
    );
    await expectRowAbsent(
      table,
      'T8PNWC_Page User 21',
      't8pnwc.page21@example.com',
    );

    await withUserListReload(testContext.page, async () => {
      await pager.nextPageButton.click();
    });
    await table.expectRowsListed([
      {
        'User name': 'T8PNWC_Page User 21',
        Email: 't8pnwc.page21@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T8PNWC_Page User 01',
      't8pnwc.page01@example.com',
    );

    await withUserListReload(testContext.page, async () => {
      await pager.previousPageButton.click();
    });
    await table.expectRowsListed([
      {
        'User name': 'T8PNWC_Page User 01',
        Email: 't8pnwc.page01@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T8PNWC_Page User 21',
      't8pnwc.page21@example.com',
    );

    await withUserListReload(testContext.page, async () => {
      await pager.pageButton('2').click();
    });
    await table.expectRowsListed([
      {
        'User name': 'T8PNWC_Page User 21',
        Email: 't8pnwc.page21@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T8PNWC_Page User 01',
      't8pnwc.page01@example.com',
    );
  });

  test('T9_Search Users by Email with Exact Match', async ({ testContext }) => {
    // UI Search is contains-only; full unique email makes the result set equivalent.
    await seedUsers([
      {
        name: 'T9SUBEWEM_John Doe',
        email: 't9subewem.johndoe@example.com',
      },
      {
        name: 'T9SUBEWEM_John Smith',
        email: 't9subewem.john.smith@example.com',
      },
      {
        name: 'T9SUBEWEM_Johnny Roe',
        email: 't9subewem.johnny.roe@example.com',
      },
      {
        name: 'T9SUBEWEM_Jane Doe',
        email: 't9subewem.jane.doe@example.com',
      },
    ]);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);

    // Contains-only Search UI; full unique email ≈ exact for these seeds.
    await table.searchColumn('Email', 't9subewem.johndoe@example.com');
    await expectColumnEquals(table, 'Email', 't9subewem.johndoe@example.com');
    await table.expectRowsListed([
      {
        'User name': 'T9SUBEWEM_John Doe',
        Email: 't9subewem.johndoe@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T9SUBEWEM_John Smith',
      't9subewem.john.smith@example.com',
    );
    await expectRowAbsent(
      table,
      'T9SUBEWEM_Johnny Roe',
      't9subewem.johnny.roe@example.com',
    );
    await expectRowAbsent(
      table,
      'T9SUBEWEM_Jane Doe',
      't9subewem.jane.doe@example.com',
    );
  });

  test('T10_Search Users by Email with Partial Match', async ({
    testContext,
  }) => {
    await seedUsers([
      {
        name: 'T10SUBEWPM_John Doe',
        email: 't10subewpm.john.doe@example.com',
      },
      {
        name: 'T10SUBEWPM_Johnny Roe',
        email: 't10subewpm.johnny.roe@example.com',
      },
      {
        name: 'T10SUBEWPM_Johnson Lee',
        email: 't10subewpm.johnson.lee@example.com',
      },
      {
        name: 'T10SUBEWPM_John Smith',
        email: 't10subewpm.john.smith@example.com',
      },
      {
        name: 'T10SUBEWPM_Jane Doe',
        email: 't10subewpm.jane.doe@example.com',
      },
    ]);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);

    await table.searchColumn('Email', 'john');
    await expectColumnContains(table, 'Email', 'john');
    await table.expectRowsListed([
      {
        'User name': 'T10SUBEWPM_John Doe',
        Email: 't10subewpm.john.doe@example.com',
      },
      {
        'User name': 'T10SUBEWPM_Johnny Roe',
        Email: 't10subewpm.johnny.roe@example.com',
      },
      {
        'User name': 'T10SUBEWPM_Johnson Lee',
        Email: 't10subewpm.johnson.lee@example.com',
      },
      {
        'User name': 'T10SUBEWPM_John Smith',
        Email: 't10subewpm.john.smith@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T10SUBEWPM_Jane Doe',
      't10subewpm.jane.doe@example.com',
    );
  });

  test('T11_Search Users by Name with Exact Match', async ({ testContext }) => {
    // UI Search is contains-only; full unique name makes the result set equivalent.
    await seedUsers([
      {
        name: 'T11SUBNWEM_John Doe',
        email: 't11subnwem.john.doe@example.com',
      },
      {
        name: 'T11SUBNWEM_John Doe',
        email: 't11subnwem.john.doe2@example.com',
      },
      {
        name: 'T11SUBNWEM_John Does',
        email: 't11subnwem.john.doe3@example.com',
      },
      {
        name: 'T11SUBNWEM_John Smith',
        email: 't11subnwem.john.smith@example.com',
      },
      {
        name: 'T11SUBNWEM_Jane Doe',
        email: 't11subnwem.jane.doe@example.com',
      },
    ]);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);


    await table.searchColumn('User name', 'T11SUBNWEM_John Doe');
    await expectColumnEquals(table, 'User name', 'T11SUBNWEM_John Doe');
    await table.expectRowsListed([
      {
        'User name': 'T11SUBNWEM_John Doe',
        Email: 't11subnwem.john.doe@example.com',
      },
      {
        'User name': 'T11SUBNWEM_John Doe',
        Email: 't11subnwem.john.doe2@example.com',
      },

    ]);
    await expectRowAbsent(
      table,
      'T11SUBNWEM_John Smith',
      't11subnwem.john.smith@example.com',
    );
    await expectRowAbsent(
      table,
      'T11SUBNWEM_Jane Doe',
      't11subnwem.jane.doe@example.com',
    );
    await expectRowAbsent(
      table,
      'T11SUBNWEM_John Does',
      't11subnwem.john.doe3@example.com',
    );
  });

  test('T12_Search Users by Name with Partial Match', async ({
    testContext,
  }) => {
    await seedUsers([
      {
        name: 'T12SUBNWPM_John Doe',
        email: 't12subnwpm.john.doe@example.com',
      },
      {
        name: 'T12SUBNWPM_John Smith',
        email: 't12subnwpm.john.smith@example.com',
      },
      {
        name: 'T12SUBNWPM_Johnny Roe',
        email: 't12subnwpm.johnny.roe@example.com',
      },
      {
        name: 'T12SUBNWPM_John Adams',
        email: 't12subnwpm.john.adams@example.com',
      },
      {
        name: 'T12SUBNWPM_Jane Doe',
        email: 't12subnwpm.jane.doe@example.com',
      },
    ]);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);

    await table.searchColumn('User name', 'Joh');
    await expectColumnContains(table, 'User name', 'Joh');
    await table.expectRowsListed([
      {
        'User name': 'T12SUBNWPM_John Doe',
        Email: 't12subnwpm.john.doe@example.com',
      },
      {
        'User name': 'T12SUBNWPM_John Smith',
        Email: 't12subnwpm.john.smith@example.com',
      },
      {
        'User name': 'T12SUBNWPM_Johnny Roe',
        Email: 't12subnwpm.johnny.roe@example.com',
      },
      {
        'User name': 'T12SUBNWPM_John Adams',
        Email: 't12subnwpm.john.adams@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T12SUBNWPM_Jane Doe',
      't12subnwpm.jane.doe@example.com',
    );
  });

  test('T13_Sort Users by TestTrack Role', async ({ testContext }) => {
    // Live UI: click1 → desc, click2 → asc (cells show ADMIN/USER). Both directions covered.
    await seedUsers([
      {
        name: 'T13SUBTR_Role Admin',
        email: 't13subtr.role.admin@example.com',
        role: 'ADMIN',
      },
      {
        name: 'T13SUBTR_Role User A',
        email: 't13subtr.role.user.a@example.com',
        role: 'USER',
      },
      {
        name: 'T13SUBTR_Role User B',
        email: 't13subtr.role.user.b@example.com',
        role: 'USER',
      },
    ]);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);

    await table.searchColumn('User name', 'T13SUBTR');
    await expectColumnContains(table, 'User name', 'T13SUBTR');

    await withUserListReload(testContext.page, async () => {
      await table.sortIcon('TestTrack role').click();
    });
    await table.expectColumnOrder('TestTrack role', 'desc');
    await table.expectRowsListed([
      {
        'User name': 'T13SUBTR_Role Admin',
        Email: 't13subtr.role.admin@example.com',
      },
      {
        'User name': 'T13SUBTR_Role User A',
        Email: 't13subtr.role.user.a@example.com',
      },
      {
        'User name': 'T13SUBTR_Role User B',
        Email: 't13subtr.role.user.b@example.com',
      },
    ]);

    await withUserListReload(testContext.page, async () => {
      await table.sortIcon('TestTrack role').click();
    });
    await table.expectColumnOrder('TestTrack role', 'asc');
    await table.expectRowsListed([
      {
        'User name': 'T13SUBTR_Role Admin',
        Email: 't13subtr.role.admin@example.com',
      },
      {
        'User name': 'T13SUBTR_Role User A',
        Email: 't13subtr.role.user.a@example.com',
      },
      {
        'User name': 'T13SUBTR_Role User B',
        Email: 't13subtr.role.user.b@example.com',
      },
    ]);
  });

  test('T14_Users Are Divided by Status in Separate Tabs', async ({
    testContext,
  }) => {
    await seedUsers([
      {
        name: 'T14UADBSIST_Active Ann',
        email: 't14uadbsist.active.ann@example.com',
        status: 'ACTIVE',
      },
      {
        name: 'T14UADBSIST_Active Ben',
        email: 't14uadbsist.active.ben@example.com',
        status: 'ACTIVE',
      },
      {
        name: 'T14UADBSIST_Active Cam',
        email: 't14uadbsist.active.cam@example.com',
        status: 'ACTIVE',
      },
      {
        name: 'T14UADBSIST_Inactive Dan',
        email: 't14uadbsist.inactive.dan@example.com',
        status: 'INACTIVE',
      },
      {
        name: 'T14UADBSIST_Inactive Eve',
        email: 't14uadbsist.inactive.eve@example.com',
        status: 'INACTIVE',
      },
      {
        name: 'T14UADBSIST_Inactive Fay',
        email: 't14uadbsist.inactive.fay@example.com',
        status: 'INACTIVE',
      },
      {
        name: 'T14UADBSIST_Invited Gus',
        email: 't14uadbsist.invited.gus@example.com',
        status: 'INVITED',
      },
      {
        name: 'T14UADBSIST_Invited Hal',
        email: 't14uadbsist.invited.hal@example.com',
        status: 'INVITED',
      },
      {
        name: 'T14UADBSIST_Invited Ivy',
        email: 't14uadbsist.invited.ivy@example.com',
        status: 'INVITED',
      },
    ]);

    await loginAsAdmin(testContext);
    await testContext.usersListPage.open();
    const table = usersTable(testContext);
    const filter = userFilter(testContext);

    await expect(
      filter.root.locator('p-togglebutton', { hasText: /^\s*Active\s*$/ }),
    ).toBeVisible();
    await expect(
      filter.root.locator('p-togglebutton', { hasText: /^\s*Inactive\s*$/ }),
    ).toBeVisible();
    await expect(
      filter.root.locator('p-togglebutton', { hasText: /^\s*Invited\s*$/ }),
    ).toBeVisible();

    // Active is selected by default — clicking it may not reload /user/all.
    await filter.expectSelected('Active');
    await table.searchColumn('User name', 'T14UADBSIST');
    await expectColumnContains(table, 'User name', 'T14UADBSIST');
    await table.expectRowsListed([
      {
        'User name': 'T14UADBSIST_Active Ann',
        Email: 't14uadbsist.active.ann@example.com',
      },
      {
        'User name': 'T14UADBSIST_Active Ben',
        Email: 't14uadbsist.active.ben@example.com',
      },
      {
        'User name': 'T14UADBSIST_Active Cam',
        Email: 't14uadbsist.active.cam@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T14UADBSIST_Inactive Dan',
      't14uadbsist.inactive.dan@example.com',
    );
    await expectRowAbsent(
      table,
      'T14UADBSIST_Invited Gus',
      't14uadbsist.invited.gus@example.com',
    );

    await withUserListReload(testContext.page, async () => {
      await filter.userFilterButton('Inactive').click();
    });
    await table.searchColumn('User name', 'T14UADBSIST');
    await table.expectRowsListed([
      {
        'User name': 'T14UADBSIST_Inactive Dan',
        Email: 't14uadbsist.inactive.dan@example.com',
      },
      {
        'User name': 'T14UADBSIST_Inactive Eve',
        Email: 't14uadbsist.inactive.eve@example.com',
      },
      {
        'User name': 'T14UADBSIST_Inactive Fay',
        Email: 't14uadbsist.inactive.fay@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T14UADBSIST_Active Ann',
      't14uadbsist.active.ann@example.com',
    );
    await expectRowAbsent(
      table,
      'T14UADBSIST_Invited Gus',
      't14uadbsist.invited.gus@example.com',
    );

    await withUserListReload(testContext.page, async () => {
      await filter.userFilterButton('Invited').click();
    });
    await table.searchColumn('User name', 'T14UADBSIST');
    await table.expectRowsListed([
      {
        'User name': 'T14UADBSIST_Invited Gus',
        Email: 't14uadbsist.invited.gus@example.com',
      },
      {
        'User name': 'T14UADBSIST_Invited Hal',
        Email: 't14uadbsist.invited.hal@example.com',
      },
      {
        'User name': 'T14UADBSIST_Invited Ivy',
        Email: 't14uadbsist.invited.ivy@example.com',
      },
    ]);
    await expectRowAbsent(
      table,
      'T14UADBSIST_Active Ann',
      't14uadbsist.active.ann@example.com',
    );
    await expectRowAbsent(
      table,
      'T14UADBSIST_Inactive Dan',
      't14uadbsist.inactive.dan@example.com',
    );
  });
});
