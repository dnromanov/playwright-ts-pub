import type { BaseControl } from './BaseControl';

export type ControlPattern = 'link' | 'button' | 'label' | 'icon' | 'textfield' | 'dropdown';

export type LocatorMethod =
  | 'getByRole'
  | 'getByText'
  | 'getByLabel'
  | 'getByPlaceholder'
  | 'getByAltText'
  | 'getByTitle'
  | 'getByTestId'
  | 'locator';

export type LocatorSpec = {
  method: LocatorMethod;
  arg: string | RegExp;
  options?: object;
};

export type ControlEntry =
  | {
      pattern: ControlPattern;
      control: BaseControl;
      factory?: never;
    }
  | {
      pattern: ControlPattern;
      factory: (name: string) => BaseControl;
      control?: never;
    };
