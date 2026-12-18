import { Locator } from '@playwright/test';
import { BaseModule } from './BaseModule';
import { Button } from '../controls/Button';
import { TextField } from '../controls/TextField';
import { LocatorSpec } from '../controls/LocatorSpec';
import type { ControlEntry, LocatorSpec as LocatorSpecType } from '../controls/types';

/**
 * Column-search overlay opened from a table Search icon.
 * Root: visible popover search container.
 */
export class SearchContainer extends BaseModule {
  static locatorSpec(_name?: string): LocatorSpecType {
    // Prefer the open popover — multiple p-popover hosts exist in the DOM.
    return LocatorSpec.locator(
      '.p-popover:visible .c-base__overlay-search-container',
    );
  }

  static nestedLocatorSpec(name?: string): LocatorSpecType {
    return SearchContainer.locatorSpec(name);
  }

  readonly searchTextfield = new TextField(
    this.root,
    LocatorSpec.byPlaceholder('Search...'),
  );

  readonly clearButton = new Button(this.root, 'Clear');

  readonly searchButton = new Button(this.root, 'Search');

  constructor(scopeOrRoot: Locator, specOrFlag: LocatorSpecType | true) {
    super(scopeOrRoot, specOrFlag);
  }

  protected createFromRoot(root: Locator): this {
    return new SearchContainer(root, true) as this;
  }

  protected get controlRegistry(): Record<string, ControlEntry> {
    return {
      searchTextfield: { pattern: 'textfield', control: this.searchTextfield },
      clearButton: { pattern: 'button', control: this.clearButton },
      searchButton: { pattern: 'button', control: this.searchButton },
    };
  }
}
