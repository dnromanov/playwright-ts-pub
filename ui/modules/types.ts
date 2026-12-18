import type { Locator } from '@playwright/test';
import type { BaseModule } from './BaseModule';

export type ModuleEntry = {
  /** Top-level: under moduleScope / page. */
  create: (scope: Locator, name?: string) => BaseModule;
  /** Nested: under parent.root. */
  createNested: (scope: Locator, name?: string) => BaseModule;
};
