import { Locator } from '@playwright/test';
import { BaseModule } from './BaseModule';
import { Label } from '../controls/Label';
import { LocatorSpec } from '../controls/LocatorSpec';
import type { ControlEntry, LocatorSpec as LocatorSpecType } from '../controls/types';

export class AdministrationHeader extends BaseModule {
  static locatorSpec(_name?: string): LocatorSpecType {
    return LocatorSpec.locator('.administration__header');
  }

  static nestedLocatorSpec(name?: string): LocatorSpecType {
    return AdministrationHeader.locatorSpec(name);
  }

  readonly pageTitleLabel = new Label(
    this.root,
    LocatorSpec.locator('.administration__header-title'),
  );

  constructor(scopeOrRoot: Locator, specOrFlag: LocatorSpecType | true) {
    super(scopeOrRoot, specOrFlag);
  }

  protected createFromRoot(root: Locator): this {
    return new AdministrationHeader(root, true) as this;
  }

  protected get controlRegistry(): Record<string, ControlEntry> {
    return {
      pageTitleLabel: { pattern: 'label', control: this.pageTitleLabel },
    };
  }
}
