import { Locator } from '@playwright/test';
import { BaseModule } from './BaseModule';
import { Button } from '../controls/Button';
import { Dropdown } from '../controls/Dropdown';
import { LocatorSpec } from '../controls/LocatorSpec';
import type { ControlEntry, LocatorSpec as LocatorSpecType } from '../controls/types';

/**
 * Users List (and similar) table paginator — root {@code p-paginator} only.
 */
export class Paginator extends BaseModule {
  static locatorSpec(_name?: string): LocatorSpecType {
    return LocatorSpec.locator('p-paginator');
  }

  static nestedLocatorSpec(name?: string): LocatorSpecType {
    return Paginator.locatorSpec(name);
  }

  readonly firstPageButton = new Button(
    this.root,
    LocatorSpec.byRole('button', { name: 'First Page' }),
  );

  readonly previousPageButton = new Button(
    this.root,
    LocatorSpec.byRole('button', { name: 'Previous Page' }),
  );

  readonly nextPageButton = new Button(
    this.root,
    LocatorSpec.byRole('button', { name: 'Next Page' }),
  );

  readonly lastPageButton = new Button(
    this.root,
    LocatorSpec.byRole('button', { name: 'Last Page' }),
  );

  readonly rowsPerPageDropdown = new Dropdown(
    this.root,
    LocatorSpec.locator('p-select.p-paginator-rpp-dropdown'),
  );

  constructor(scopeOrRoot: Locator, specOrFlag: LocatorSpecType | true) {
    super(scopeOrRoot, specOrFlag);
  }

  protected createFromRoot(root: Locator): this {
    return new Paginator(root, true) as this;
  }

  pageButton(name: string): Button {
    return new Button(
      this.root,
      LocatorSpec.byRole('button', { name, exact: true }),
    );
  }

  /**
   * Selects Rows Per Page and waits for the users list reload when on Users List.
   */
  async selectRowsPerPage(value: string): Promise<void> {
    const page = this.root.page();
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/api/v1/user/all') && response.ok(),
    );
    await this.rowsPerPageDropdown.select(value);
    await responsePromise;
  }

  protected get controlRegistry(): Record<string, ControlEntry> {
    return {
      firstPageButton: { pattern: 'button', control: this.firstPageButton },
      previousPageButton: {
        pattern: 'button',
        control: this.previousPageButton,
      },
      nextPageButton: { pattern: 'button', control: this.nextPageButton },
      lastPageButton: { pattern: 'button', control: this.lastPageButton },
      pageButton: {
        pattern: 'button',
        factory: (name) => this.pageButton(name),
      },
      rowsPerPageDropdown: {
        pattern: 'dropdown',
        control: this.rowsPerPageDropdown,
      },
    };
  }
}
