import { Locator } from '@playwright/test';
import { BaseControl } from './BaseControl';
import { LocatorSpec as LocatorSpecBuilder, resolveLocator } from './LocatorSpec';
import type { LocatorSpec } from './types';

export class Button extends BaseControl {
  constructor(scope: Locator, spec: LocatorSpec);
  constructor(scope: Locator, name: string);
  constructor(scope: Locator, specOrName: LocatorSpec | string) {
    const spec: LocatorSpec =
      typeof specOrName === 'string'
        ? LocatorSpecBuilder.byRole('button', { name: specOrName })
        : specOrName;
    super(resolveLocator(scope, spec));
  }
}
