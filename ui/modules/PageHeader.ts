import { Locator } from '@playwright/test';
import { BaseModule } from './BaseModule';
import { Button } from '../controls/Button';
import { Link } from '../controls/Link';
import { Label } from '../controls/Label';
import { LocatorSpec } from '../controls/LocatorSpec';
import type { ControlEntry, LocatorSpec as LocatorSpecType } from '../controls/types';

export class PageHeader extends BaseModule {
  /** Used by getModule (page-level). */
  static locatorSpec(name?: string): LocatorSpecType {
    return name
      ? LocatorSpec.byRole('banner', { name })
      : LocatorSpec.locator('app-header');
  }

  /** Used by getModuleWithParent (under another module). */
  static nestedLocatorSpec(name?: string): LocatorSpecType {
    return name
      ? LocatorSpec.byRole('banner', { name })
      : LocatorSpec.locator('app-header');
  }

  /** Fixed control — locator baked in at construction. */
  readonly administrationLink = new Link(
    this.root,
    LocatorSpec.byRole('link', { name: 'Administration' }),
  );

  /** Fixed control via name shorthand overload. */
  readonly saveButton = new Button(this.root, 'Save');

  constructor(scopeOrRoot: Locator, specOrFlag: LocatorSpecType | true) {
    super(scopeOrRoot, specOrFlag);
  }

  protected createFromRoot(root: Locator): this {
    return new PageHeader(root, true) as this;
  }

  /** Builds a header link by accessible name. */
  headerTabLink(name: string): Link {
    return new Link(this.root, name);
  }

  userNameLabel(name: string): Label {
    return new Label(this.root, name);
  }

  /** Builds an action button by accessible name. */
  actionButton(name: string): Button {
    return new Button(this.root, name);
  }

  protected get controlRegistry(): Record<string, ControlEntry> {
    return {
      administrationLink: { pattern: 'link', control: this.administrationLink },
      adminLink: { pattern: 'link', control: this.administrationLink },
      headerTabLink: { pattern: 'link', factory: (name) => this.headerTabLink(name) },
      userNameLabel: { pattern: 'link', factory: (name) => this.userNameLabel(name) },
      saveButton: { pattern: 'button', control: this.saveButton },
      actionButton: {
        pattern: 'button',
        factory: (name) => this.actionButton(name),
      },
    };
  }
}
