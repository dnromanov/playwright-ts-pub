import { Locator } from '@playwright/test';

/**
 * Base for atomic UI controls (links, buttons, text fields, etc.).
 * Not a module — modules own controls as properties or factories.
 */
export abstract class BaseControl {
  constructor(protected readonly root: Locator) {}

  async click(): Promise<void> {
    await this.root.click();
  }

  nth(index: number): BaseControl {
    return new (class extends BaseControl {})(this.root.nth(index));
  }
}
