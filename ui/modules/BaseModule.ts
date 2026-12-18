import { Locator, expect } from '@playwright/test';
import { BaseControl } from '../controls/BaseControl';
import { resolveLocator } from '../controls/LocatorSpec';
import type {
  ControlEntry,
  ControlPattern,
  LocatorSpec,
} from '../controls/types';

/**
 * Base for reusable UI fragments scoped to a root locator
 * (toolbars, tiles, panels, headers, etc.).
 */
export abstract class BaseModule {
  readonly root: Locator;

  constructor(scopeOrRoot: Locator, specOrFlag: LocatorSpec | true) {
    this.root =
      specOrFlag === true
        ? scopeOrRoot
        : resolveLocator(scopeOrRoot, specOrFlag);
  }

  protected abstract createFromRoot(root: Locator): this;

  protected abstract get controlRegistry(): Record<string, ControlEntry>;

  nth(index: number): this {
    return this.createFromRoot(this.root.nth(index));
  }

  getControl(
    pattern: ControlPattern,
    nameOrAlias: string,
    param?: string,
  ): BaseControl {
    const entry = this.controlRegistry[nameOrAlias];
    if (!entry) {
      throw new Error(
        `Unknown control "${nameOrAlias}" on ${this.constructor.name}.`,
      );
    }
    if (entry.pattern !== pattern) {
      throw new Error(
        `Control "${nameOrAlias}" on ${this.constructor.name} is a ${entry.pattern}, not a ${pattern}.`,
      );
    }
    if (entry.factory) {
      if (param === undefined) {
        throw new Error(
          `Control "${nameOrAlias}" on ${this.constructor.name} requires a name parameter.`,
        );
      }
      return entry.factory(param);
    }
    if (param !== undefined) {
      throw new Error(
        `Control "${nameOrAlias}" on ${this.constructor.name} is fixed and does not take a name parameter.`,
      );
    }
    return entry.control;
  }

  async expectVisible(): Promise<void> {
    await expect(this.root).toBeVisible();
  }

  async expectHidden(): Promise<void> {
    await expect(this.root).toBeHidden();
  }

  protected locator(selector: string): Locator {
    return this.root.locator(selector);
  }
}
