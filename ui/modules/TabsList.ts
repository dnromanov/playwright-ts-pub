import { Locator } from '@playwright/test';
import { BaseModule } from './BaseModule';
import { Label } from '../controls/Label';
import { LocatorSpec } from '../controls/LocatorSpec';
import type { ControlEntry, LocatorSpec as LocatorSpecType } from '../controls/types';

/**
 * Administration submenu tabs. Root is {@code [role="tablist"]} only
 * (do not comma-OR with {@code p-tablist}).
 */
export class TabsList extends BaseModule {
  static locatorSpec(_name?: string): LocatorSpecType {
    return LocatorSpec.locator('[role="tablist"]');
  }

  static nestedLocatorSpec(name?: string): LocatorSpecType {
    return TabsList.locatorSpec(name);
  }

  readonly usersLabel = new Label(
    this.root,
    LocatorSpec.byRole('tab', { name: 'Users' }),
  );

  readonly testCaseTemplatesLabel = new Label(
    this.root,
    LocatorSpec.byRole('tab', { name: 'Test case templates' }),
  );

  constructor(scopeOrRoot: Locator, specOrFlag: LocatorSpecType | true) {
    super(scopeOrRoot, specOrFlag);
  }

  protected createFromRoot(root: Locator): this {
    return new TabsList(root, true) as this;
  }

  protected get controlRegistry(): Record<string, ControlEntry> {
    return {
      usersLabel: { pattern: 'label', control: this.usersLabel },
      testCaseTemplatesLabel: {
        pattern: 'label',
        control: this.testCaseTemplatesLabel,
      },
    };
  }
}
