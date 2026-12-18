import { Locator } from '@playwright/test';
import { BaseControl } from './BaseControl';
import { LocatorSpec as LocatorSpecBuilder, resolveLocator } from './LocatorSpec';
import type { LocatorSpec } from './types';

/**
 * Clickable table/header icon (search {@code i.ic-search}, sort {@code img[alt=sort]}, …).
 */
export class Icon extends BaseControl {
  constructor(scope: Locator, spec: LocatorSpec);
  constructor(scope: Locator, name: string);
  constructor(scope: Locator, specOrName: LocatorSpec | string) {
    const spec: LocatorSpec =
      typeof specOrName === 'string'
        ? LocatorSpecBuilder.locator(
            `i.ic-${nameToClass(specOrName)}, img[alt="${specOrName}"]`,
          )
        : specOrName;
    super(resolveLocator(scope, spec));
  }
}

function nameToClass(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '-');
}
