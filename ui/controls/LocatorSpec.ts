import { Locator } from '@playwright/test';
import type { LocatorSpec as LocatorSpecType } from './types';

export const LocatorSpec = {
  byRole(
    role: Parameters<Locator['getByRole']>[0],
    options?: Parameters<Locator['getByRole']>[1],
  ): LocatorSpecType {
    return { method: 'getByRole', arg: role, options };
  },
  byText(
    text: string | RegExp,
    options?: Parameters<Locator['getByText']>[1],
  ): LocatorSpecType {
    return { method: 'getByText', arg: text, options };
  },
  byLabel(
    text: string | RegExp,
    options?: Parameters<Locator['getByLabel']>[1],
  ): LocatorSpecType {
    return { method: 'getByLabel', arg: text, options };
  },
  byPlaceholder(
    text: string | RegExp,
    options?: Parameters<Locator['getByPlaceholder']>[1],
  ): LocatorSpecType {
    return { method: 'getByPlaceholder', arg: text, options };
  },
  byAltText(
    text: string | RegExp,
    options?: Parameters<Locator['getByAltText']>[1],
  ): LocatorSpecType {
    return { method: 'getByAltText', arg: text, options };
  },
  byTitle(
    text: string | RegExp,
    options?: Parameters<Locator['getByTitle']>[1],
  ): LocatorSpecType {
    return { method: 'getByTitle', arg: text, options };
  },
  byTestId(testId: string | RegExp): LocatorSpecType {
    return { method: 'getByTestId', arg: testId };
  },
  locator(
    selector: string,
    options?: Parameters<Locator['locator']>[1],
  ): LocatorSpecType {
    return { method: 'locator', arg: selector, options };
  },
};

export function resolveLocator(scope: Locator, spec: LocatorSpecType): Locator {
  switch (spec.method) {
    case 'getByRole':
      return scope.getByRole(
        spec.arg as Parameters<Locator['getByRole']>[0],
        spec.options as Parameters<Locator['getByRole']>[1],
      );
    case 'getByText':
      return scope.getByText(
        spec.arg,
        spec.options as Parameters<Locator['getByText']>[1],
      );
    case 'getByLabel':
      return scope.getByLabel(
        spec.arg,
        spec.options as Parameters<Locator['getByLabel']>[1],
      );
    case 'getByPlaceholder':
      return scope.getByPlaceholder(
        spec.arg,
        spec.options as Parameters<Locator['getByPlaceholder']>[1],
      );
    case 'getByAltText':
      return scope.getByAltText(
        spec.arg,
        spec.options as Parameters<Locator['getByAltText']>[1],
      );
    case 'getByTitle':
      return scope.getByTitle(
        spec.arg,
        spec.options as Parameters<Locator['getByTitle']>[1],
      );
    case 'getByTestId':
      return scope.getByTestId(spec.arg);
    case 'locator':
      return scope.locator(
        spec.arg as string,
        spec.options as Parameters<Locator['locator']>[1],
      );
    default:
      throw new Error(`Unknown locator method: ${(spec as LocatorSpecType).method}`);
  }
}
