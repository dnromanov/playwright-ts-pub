import { Locator } from '@playwright/test';
import { BaseModule } from '../BaseModule';
import { Button } from '../../controls/Button';
import { Label } from '../../controls/Label';
import { LocatorSpec } from '../../controls/LocatorSpec';
import type { ControlEntry, LocatorSpec as LocatorSpecType } from '../../controls/types';

/**
 * Parent for modal dialogs (form dialogs and confirmations).
 * Scoped to PrimeNG `.p-dialog` so popovers/menus with role=dialog are excluded.
 */
export class BaseDialog extends BaseModule {
  /** Used by getModule (page-level). Dialogs are not nested under other modules. */
  static locatorSpec(name?: string): LocatorSpecType {
    return name
      ? LocatorSpec.locator('.p-dialog', { hasText: name })
      : LocatorSpec.locator('.p-dialog');
  }

  /** Header dismiss on closable form dialogs (icon-only, no accessible name). */
  readonly closeButton = new Button(
    this.root,
    LocatorSpec.locator('button.close'),
  );

  protected createFromRoot(root: Locator): this {
    return new BaseDialog(root, true) as this;
  }

  /** Footer / confirmation action by accessible name (Cancel, Save, Yes, No, …). */
  actionButton(name: string): Button {
    return new Button(this.root, name);
  }

  titleLabel(name: string): Label {
    return new Label(this.root, name);
  }

  protected get controlRegistry(): Record<string, ControlEntry> {
    return {
      closeButton: { pattern: 'button', control: this.closeButton },
      actionButton: {
        pattern: 'button',
        factory: (name) => this.actionButton(name),
      },
    };
  }
}
