import { Locator, expect } from '@playwright/test';
import { BaseModule } from './BaseModule';
import { Button } from '../controls/Button';
import { LocatorSpec } from '../controls/LocatorSpec';
import type { ControlEntry, LocatorSpec as LocatorSpecType } from '../controls/types';

/**
 * Active / Inactive / Invited status toggles on Users List.
 * Toggle hosts are {@code p-togglebutton} (not {@code role=button}).
 */
export class UserFilter extends BaseModule {
  static locatorSpec(_name?: string): LocatorSpecType {
    return LocatorSpec.locator('.users__filter');
  }

  static nestedLocatorSpec(name?: string): LocatorSpecType {
    return UserFilter.locatorSpec(name);
  }

  readonly clearFilterButton = new Button(
    this.root,
    LocatorSpec.locator('button.users__filter--clear-button'),
  );

  constructor(scopeOrRoot: Locator, specOrFlag: LocatorSpecType | true) {
    super(scopeOrRoot, specOrFlag);
  }

  protected createFromRoot(root: Locator): this {
    return new UserFilter(root, true) as this;
  }

  userFilterButton(name: string): Button {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new Button(
      this.root,
      LocatorSpec.locator('p-togglebutton', {
        hasText: new RegExp(`^\\s*${escaped}\\s*$`),
      }),
    );
  }

  async expectSelected(name: string): Promise<void> {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await expect(
      this.root.locator('p-togglebutton', {
        hasText: new RegExp(`^\\s*${escaped}\\s*$`),
      }),
    ).toHaveClass(/p-togglebutton-checked/);
  }

  protected get controlRegistry(): Record<string, ControlEntry> {
    return {
      userFilterButton: {
        pattern: 'button',
        factory: (name) => this.userFilterButton(name),
      },
      clearFilterButton: {
        pattern: 'button',
        control: this.clearFilterButton,
      },
    };
  }
}
