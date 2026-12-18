/**
 * Base class for API entities. Subclasses are serialized to and from JSON.
 */
export type TableColumnBinding = {
  column: string;
  required: boolean;
};

export abstract class BaseEntity {
  toJson(): string {
    return JSON.stringify(this);
  }

  /**
   * Implemented by subclasses to map a single column-label → value row
   * into an entity instance.
   */
  static toEntity(_row: Record<string, string>): BaseEntity {
    throw new Error(`${this.name}.toEntity() is not implemented`);
  }

  /** Shared helper: read one column with required/optional semantics. */
  protected static readColumn(
    row: Record<string, string>,
    column: string,
    required: boolean,
  ): string {
    const value = row[column]?.trim() ?? '';
    if (required && !value) {
      throw new Error(`Data table is missing required value for "${column}"`);
    }
    return value;
  }

  /**
   * Shared helper: apply a property-to-column binding map to a new entity.
   * Binding keys are entity property names; binding values specify the column label + required flag.
   */
  protected static mapRowToEntity<E extends BaseEntity>(
    row: Record<string, string>,
    EntityClass: new () => E,
    bindings: Record<string, TableColumnBinding>,
  ): E {
    const entity = new EntityClass();
    for (const [property, { column, required }] of Object.entries(bindings)) {
      (entity as unknown as Record<string, string>)[property] = this.readColumn(
        row,
        column,
        required,
      );
    }
    return entity;
  }

  static fromJson<T>(json: string): T {
    return JSON.parse(json) as T;
  }

  static toJson(entities: BaseEntity[]): string {
    return JSON.stringify(entities);
  }
}
