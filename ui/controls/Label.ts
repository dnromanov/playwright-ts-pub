import { Locator, expect } from '@playwright/test';
import { BaseControl } from './BaseControl';
import { LocatorSpec as LocatorSpecBuilder, resolveLocator } from './LocatorSpec';
import type { LocatorSpec } from './types';

export class Label extends BaseControl {
  constructor(scope: Locator, spec: LocatorSpec);
  constructor(scope: Locator, name: string);
  constructor(scope: Locator, specOrName: LocatorSpec | string) {
    const spec: LocatorSpec =
      typeof specOrName === 'string'
        ? LocatorSpecBuilder.byText(specOrName)
        : specOrName;
    super(resolveLocator(scope, spec));
  }

  async expectValue(value: string | RegExp): Promise<void> {
    await expect(this.root).toHaveText(value);
  }
}
