import { Locator } from '@playwright/test';
import { BaseTable } from './BaseTable';
import { LocatorSpec } from '../../controls/LocatorSpec';
import type { ControlEntry, LocatorSpec as LocatorSpecType } from '../../controls/types';

/**
 * Users List grid. Root: {@code .users__table p-table} only (no comma-OR).
 */
export class UsersTable extends BaseTable {
  static locatorSpec(_name?: string): LocatorSpecType {
    return LocatorSpec.locator('.users__table p-table');
  }

  static nestedLocatorSpec(name?: string): LocatorSpecType {
    return UsersTable.locatorSpec(name);
  }

  constructor(scopeOrRoot: Locator, specOrFlag: LocatorSpecType | true) {
    super(scopeOrRoot, specOrFlag);
  }

  protected createFromRoot(root: Locator): this {
    return new UsersTable(root, true) as this;
  }

  protected listReloadPath(): string | null {
    return '/api/v1/user/all';
  }

  protected get controlRegistry(): Record<string, ControlEntry> {
    return {
      ...this.baseTableControlRegistry,
    };
  }
}
