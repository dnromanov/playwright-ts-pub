import { Locator } from '@playwright/test';
import { BaseModule } from './BaseModule';
import { Link } from '../controls/Link';
import { LocatorSpec } from '../controls/LocatorSpec';
import type { ControlEntry, LocatorSpec as LocatorSpecType } from '../controls/types';

export class HeaderNav extends BaseModule {
  /** Page-level: unique among all navigations. */
  static locatorSpec(name?: string): LocatorSpecType {
    return LocatorSpec.byRole('navigation', {
      name: name ?? 'Main',
    });
  }

  /** Under a parent: often a simpler relative selector. */
  static nestedLocatorSpec(name?: string): LocatorSpecType {
    return name
      ? LocatorSpec.byRole('navigation', { name })
      : LocatorSpec.locator('nav');
  }

  readonly homeLink = new Link(
    this.root,
    LocatorSpec.byRole('link', { name: 'Home' }),
  );

  constructor(scopeOrRoot: Locator, specOrFlag: LocatorSpecType | true) {
    super(scopeOrRoot, specOrFlag);
  }

  protected createFromRoot(root: Locator): this {
    return new HeaderNav(root, true) as this;
  }

  headerLink(name: string): Link {
    return new Link(this.root, name);
  }

  protected get controlRegistry(): Record<string, ControlEntry> {
    return {
      homeLink: { pattern: 'link', control: this.homeLink },
      headerLink: { pattern: 'link', factory: (name) => this.headerLink(name) },
    };
  }
}
