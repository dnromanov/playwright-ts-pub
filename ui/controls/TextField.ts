import { Locator } from '@playwright/test';
import { BaseControl } from './BaseControl';
import { LocatorSpec as LocatorSpecBuilder, resolveLocator } from './LocatorSpec';
import type { LocatorSpec } from './types';

/**
 * Text input control (search overlays, form fields).
 */
export class TextField extends BaseControl {
  constructor(scope: Locator, spec: LocatorSpec);
  constructor(scope: Locator, name: string);
  constructor(scope: Locator, specOrName: LocatorSpec | string) {
    const spec: LocatorSpec =
      typeof specOrName === 'string'
        ? LocatorSpecBuilder.byPlaceholder(specOrName)
        : specOrName;
    super(resolveLocator(scope, spec));
  }

  async fill(value: string): Promise<void> {
    await this.root.fill(value);
  }

  async clear(): Promise<void> {
    await this.root.clear();
  }
}
