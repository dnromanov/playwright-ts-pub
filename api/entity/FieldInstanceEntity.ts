import { BaseEntity } from './BaseEntity';

/**
 * OpenAPI {@code FieldInstanceDto} — template field value on a test case.
 */
export class FieldInstanceEntity extends BaseEntity {
  id?: number;
  fieldDefinitionId!: number;
  value!: string;
  customValues?: string[];
  isDefaultValue?: boolean;
}
