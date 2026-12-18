import { Locator, expect } from '@playwright/test';
import { BaseModule } from '../BaseModule';
import { SearchContainer } from '../SearchContainer';
import { Button } from '../../controls/Button';
import { Icon } from '../../controls/Icon';
import { LocatorSpec } from '../../controls/LocatorSpec';
import type { ControlEntry, LocatorSpec as LocatorSpecType } from '../../controls/types';

/**
 * Shared PrimeNG {@code p-table} behaviour for Projects / Users / User projects /
 * Templates (and other) grids. Live UI common structure:
 * - root {@code p-table}
 * - header {@code thead th} → {@code .c-base__table-header > span.headers} + {@code app-table-filters}
 * - search {@code i.ic-search}, sort {@code img[alt=sort]} under {@code .c-base__table-header__buttons}
 * - body {@code tbody tr > td}; row actions = icon buttons in the last column
 */
export abstract class BaseTable extends BaseModule {
  /** Used by getModule (page-level). Subclasses may override with a tighter root. */
  static locatorSpec(name?: string): LocatorSpecType {
    return name
      ? LocatorSpec.locator('p-table', { hasText: name })
      : LocatorSpec.locator('p-table');
  }

  /** Used by getModuleWithParent (under another module). */
  static nestedLocatorSpec(name?: string): LocatorSpecType {
    return BaseTable.locatorSpec(name);
  }

  /** Column header cell by visible {@code span.headers} text. */
  columnHeader(columnName: string): Locator {
    // `has` inner locator must be relative to each `th` — do not chain via `this.root`
    // (that embeds an ancestor path and never matches under the candidate).
    return this.root.locator('thead th').filter({
      has: this.root.page().locator('span.headers', {
        hasText: exactText(columnName),
      }),
    });
  }

  /**
   * Column-header Search icon ({@code i.ic-search} inside {@code app-table-filters}).
   * ui-map field {@code searchIcon}.
   */
  searchIcon(columnName: string): Icon {
    return new Icon(
      this.columnHeader(columnName),
      LocatorSpec.locator('app-table-filters i.ic-search'),
    );
  }

  /**
   * Column-header Sort icon ({@code img[alt=sort]}).
   * ui-map field {@code sortIcon}.
   */
  sortIcon(columnName: string): Icon {
    return new Icon(
      this.columnHeader(columnName),
      LocatorSpec.locator('app-table-filters img[alt="sort"]'),
    );
  }

  /** Data rows (excludes PrimeNG empty-message row). */
  bodyRows(): Locator {
    return this.root.locator('tbody tr').filter({
      hasNot: this.root.page().locator('td.p-datatable-emptymessage'),
    });
  }

  async rowCount(): Promise<number> {
    return this.bodyRows().count();
  }

  /** Row whose cell in {@code columnName} equals {@code cellValue}. */
  async rowByCell(columnName: string, cellValue: string): Promise<Locator> {
    const index = await this.resolveColumnIndex(columnName);
    return this.bodyRows().filter({
      has: this.root.page().locator(`td:nth-child(${index + 1})`, {
        hasText: exactText(cellValue),
      }),
    });
  }

  /** Cell locator in a row by column header name. */
  async cellInRow(row: Locator, columnName: string): Promise<Locator> {
    const index = await this.resolveColumnIndex(columnName);
    return row.locator(`td:nth-child(${index + 1})`);
  }

  /**
   * Row action button in the last column, matched by icon class fragment
   * (e.g. {@code eye}, {@code edit}, {@code copy}) or {@code img[alt]}.
   */
  async rowActionButton(
    rowColumn: string,
    rowValue: string,
    iconKey: string,
  ): Promise<Button> {
    const row = await this.rowByCell(rowColumn, rowValue);
    const key = iconKey.trim().toLowerCase().replace(/\s+/g, '-');
    return new Button(
      row.locator('td').last(),
      LocatorSpec.locator(
        `button:has(i.ic-${key}), button:has(img[alt="${iconKey}" i])`,
      ),
    );
  }

  async expectRowCount(expected: number): Promise<void> {
    await expect(this.bodyRows()).toHaveCount(expected);
  }

  async expectCellHas(
    rowColumn: string,
    rowValue: string,
    assertColumn: string,
    expected: string | RegExp,
  ): Promise<void> {
    const row = await this.rowByCell(rowColumn, rowValue);
    const cell = await this.cellInRow(row, assertColumn);
    await expect(cell).toHaveText(expected);
  }

  async expectCellContains(
    rowColumn: string,
    rowValue: string,
    assertColumn: string,
    contains: string,
  ): Promise<void> {
    const row = await this.rowByCell(rowColumn, rowValue);
    const cell = await this.cellInRow(row, assertColumn);
    await expect(cell).toContainText(contains);
  }

  /**
   * Asserts visible cell texts in {@code columnName} are sorted ascending or descending
   * (string localeCompare).
   */
  async expectColumnOrder(
    columnName: string,
    order: 'asc' | 'desc',
  ): Promise<void> {
    const index = await this.resolveColumnIndex(columnName);
    const texts = (
      await this.bodyRows().locator(`td:nth-child(${index + 1})`).allTextContents()
    ).map((t) => t.trim().replace(/\s+/g, ' '));
    const sorted = [...texts].sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' }),
    );
    if (order === 'desc') {
      sorted.reverse();
    }
    expect(texts, `column "${columnName}" order ${order}`).toEqual(sorted);
  }

  /**
   * Subclasses that reload via a known list API return its URL fragment
   * (e.g. {@code /api/v1/user/all}). {@code null} skips the wait.
   */
  protected listReloadPath(): string | null {
    return null;
  }

  /**
   * Opens the column Search overlay, fills the value, clicks Search, and waits
   * for {@link listReloadPath} when set.
   */
  async searchColumn(columnName: string, value: string): Promise<void> {
    // noWaitAfter: SSO/app redirects must not block the header-icon click.
    await this.columnHeader(columnName)
      .locator('app-table-filters i.ic-search')
      .click({ noWaitAfter: true });
    const search = new SearchContainer(
      this.root.page().locator('body'),
      SearchContainer.locatorSpec(),
    );
    await search.expectVisible();
    await search.searchTextfield.fill(value);
    const reloadPath = this.listReloadPath();
    const page = this.root.page();
    const responsePromise =
      reloadPath != null
        ? page.waitForResponse(
            (response) =>
              response.url().includes(reloadPath) && response.ok(),
            { timeout: 60_000 },
          )
        : Promise.resolve(null);
    await search.searchButton.click();
    await responsePromise;
  }

  /**
   * Asserts each row descriptor appears in the grid (all listed column→value pairs
   * match the same row).
   */
  async expectRowsListed(rows: Record<string, string>[]): Promise<void> {
    for (const row of rows) {
      const entries = Object.entries(row);
      if (entries.length === 0) {
        continue;
      }
      let locator = await this.rowByCell(entries[0][0], entries[0][1]);
      for (let i = 1; i < entries.length; i++) {
        const [col, val] = entries[i];
        const index = await this.resolveColumnIndex(col);
        locator = locator.filter({
          has: this.root.page().locator(`td:nth-child(${index + 1})`, {
            hasText: exactText(val),
          }),
        });
      }
      await expect(locator.first()).toBeVisible();
    }
  }

  /**
   * Shared table controls. Subclasses should merge via
   * {@code { ...this.baseTableControlRegistry, ...local }}.
   */
  protected get baseTableControlRegistry(): Record<string, ControlEntry> {
    return {
      searchIcon: {
        pattern: 'icon',
        factory: (columnName) => this.searchIcon(columnName),
      },
      sortIcon: {
        pattern: 'icon',
        factory: (columnName) => this.sortIcon(columnName),
      },
    };
  }

  /** 0-based column index from {@code span.headers} texts. */
  protected async resolveColumnIndex(columnName: string): Promise<number> {
    const headers = await this.root.locator('thead th span.headers').allTextContents();
    const normalized = headers.map((h) => h.trim().replace(/\s+/g, ' '));
    const index = normalized.findIndex(
      (h) => h.toLowerCase() === columnName.trim().toLowerCase(),
    );
    if (index < 0) {
      throw new Error(
        `Unknown column "${columnName}" on ${this.constructor.name}. Headers: ${normalized.join(', ')}`,
      );
    }
    return index;
  }
}

function exactText(value: string): RegExp {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^\\s*${escaped}\\s*$`);
}
