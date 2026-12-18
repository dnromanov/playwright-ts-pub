import { Locator, Page } from '@playwright/test';
import { TestUser } from '../config/TestUsers';
import { BaseModule } from '../ui/modules/BaseModule';
import { BaseDialog } from '../ui/modules/dialogs/BaseDialog';
import { AdministrationHeader } from '../ui/modules/AdministrationHeader';
import { HeaderNav } from '../ui/modules/HeaderNav';
import { PageHeader } from '../ui/modules/PageHeader';
import { Paginator } from '../ui/modules/Paginator';
import { SearchContainer } from '../ui/modules/SearchContainer';
import { TabsList } from '../ui/modules/TabsList';
import { UserFilter } from '../ui/modules/UserFilter';
import { UsersTable } from '../ui/modules/tables/UsersTable';
import type { ModuleEntry } from '../ui/modules/types';
import { BasePage } from '../ui/pages/BasePage';
import { LoginPage } from '../ui/pages/LoginPage';
import { ProjectPage } from '../ui/pages/ProjectPage';
import { UsersListPage } from '../ui/pages/UsersListPage';

/**
 * Per-test UI helpers (page objects + module registry).
 */
export class TestContext {
  currentUser?: TestUser;

  private _loginPage?: LoginPage;
  private _projectPage?: ProjectPage;
  private _usersListPage?: UsersListPage;

  constructor(readonly page: Page) {}

  get loginPage(): LoginPage {
    if (!this._loginPage) {
      this._loginPage = new LoginPage(this.page);
    }
    return this._loginPage;
  }

  get projectPage(): ProjectPage {
    if (!this._projectPage) {
      this._projectPage = new ProjectPage(this.page);
    }
    return this._projectPage;
  }

  get usersListPage(): UsersListPage {
    if (!this._usersListPage) {
      this._usersListPage = new UsersListPage(this.page);
    }
    return this._usersListPage;
  }

  get moduleScope(): Locator {
    return this.page.locator('body');
  }

  get moduleRegistry(): Record<string, ModuleEntry> {
    return {
      PageHeader: {
        create: (scope, name?) =>
          new PageHeader(scope, PageHeader.locatorSpec(name)),
        createNested: (scope, name?) =>
          new PageHeader(scope, PageHeader.nestedLocatorSpec(name)),
      },
      HeaderNav: {
        create: (scope, name?) =>
          new HeaderNav(scope, HeaderNav.locatorSpec(name)),
        createNested: (scope, name?) =>
          new HeaderNav(scope, HeaderNav.nestedLocatorSpec(name)),
      },
      AdministrationHeader: {
        create: (scope, name?) =>
          new AdministrationHeader(scope, AdministrationHeader.locatorSpec(name)),
        createNested: (scope, name?) =>
          new AdministrationHeader(
            scope,
            AdministrationHeader.nestedLocatorSpec(name),
          ),
      },
      TabsList: {
        create: (scope, name?) =>
          new TabsList(scope, TabsList.locatorSpec(name)),
        createNested: (scope, name?) =>
          new TabsList(scope, TabsList.nestedLocatorSpec(name)),
      },
      UserFilter: {
        create: (scope, name?) =>
          new UserFilter(scope, UserFilter.locatorSpec(name)),
        createNested: (scope, name?) =>
          new UserFilter(scope, UserFilter.nestedLocatorSpec(name)),
      },
      SearchContainer: {
        create: (scope, name?) =>
          new SearchContainer(scope, SearchContainer.locatorSpec(name)),
        createNested: (scope, name?) =>
          new SearchContainer(scope, SearchContainer.nestedLocatorSpec(name)),
      },
      Paginator: {
        create: (scope, name?) =>
          new Paginator(scope, Paginator.locatorSpec(name)),
        createNested: (scope, name?) =>
          new Paginator(scope, Paginator.nestedLocatorSpec(name)),
      },
      UsersTable: {
        create: (scope, name?) =>
          new UsersTable(scope, UsersTable.locatorSpec(name)),
        createNested: (scope, name?) =>
          new UsersTable(scope, UsersTable.nestedLocatorSpec(name)),
      },
      BaseDialog: {
        create: (scope, name?) =>
          new BaseDialog(scope, BaseDialog.locatorSpec(name)),
        createNested: () => {
          throw new Error(
            'BaseDialog cannot be nested under a parent module.',
          );
        },
      },
    };
  }

  private createFromRegistry(
    moduleName: string,
    scope: Locator,
    name: string | undefined,
    nested: boolean,
  ): BaseModule {
    const entry = this.moduleRegistry[moduleName];
    if (!entry) {
      throw new Error(`Unknown module "${moduleName}".`);
    }
    return nested
      ? entry.createNested(scope, name)
      : entry.create(scope, name);
  }

  getModule(moduleName: string, name?: string, index?: number): BaseModule {
    let module = this.createFromRegistry(
      moduleName,
      this.moduleScope,
      name,
      false,
    );
    if (index !== undefined) {
      module = module.nth(index);
    }
    return module;
  }

  getModuleWithParent(
    parentModule: BaseModule,
    childModuleName: string,
    childName?: string,
    childIndex?: number,
  ): BaseModule {
    let child = this.createFromRegistry(
      childModuleName,
      parentModule.root,
      childName,
      true,
    );
    if (childIndex !== undefined) {
      child = child.nth(childIndex);
    }
    return child;
  }

  getPageByName(name: string): BasePage {
    switch (name) {
      case 'Login':
        return this.loginPage;
      case 'Projects':
        return this.projectPage;
      case 'Users List':
        return this.usersListPage;
      default:
        throw new Error(
          `Unknown page "${name}". Expected Login, Projects, or Users List.`,
        );
    }
  }
}
