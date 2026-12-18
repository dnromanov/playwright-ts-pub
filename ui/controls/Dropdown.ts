import { Locator, expect } from '@playwright/test';
import { BaseControl } from './BaseControl';
import { LocatorSpec as LocatorSpecBuilder, resolveLocator } from './LocatorSpec';
import type { LocatorSpec } from './types';

/**
 * Select / combobox control (e.g. PrimeNG {@code p-select}).
 */
export class Dropdown extends BaseControl {
  constructor(scope: Locator, spec: LocatorSpec);
  constructor(scope: Locator, name: string);
  constructor(scope: Locator, specOrName: LocatorSpec | string) {
    const spec: LocatorSpec =
      typeof specOrName === 'string'
        ? LocatorSpecBuilder.byLabel(specOrName)
        : specOrName;
    super(resolveLocator(scope, spec));
  }

  async select(value: string): Promise<void> {
    await this.root.click();
    await this.root.page().getByRole('option', { name: value, exact: true }).click();
  }

  async expectValue(value: string): Promise<void> {
    await expect(this.root).toContainText(value);
  }
}
