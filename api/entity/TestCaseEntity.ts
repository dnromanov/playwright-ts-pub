import { BaseEntity } from './BaseEntity';
import { FieldInstanceEntity } from './FieldInstanceEntity';

/**
 * OpenAPI {@code TestCaseDto} — request/response body for test case update.
 */
export class TestCaseEntity extends BaseEntity {
  id!: number;
  projectId!: number;
  folderId?: number;
  name!: string;
  originalName!: string;
  prefix?: string;
  version!: number;
  template?: {
    id?: number;
    name?: string;
    fieldDefinitions?: Array<{
      id?: number;
      name?: string;
      type?: string;
      order?: number;
    }>;
  };
  fieldInstances?: FieldInstanceEntity[];
  testRunInfoDtoList?: unknown[];
  files?: string[];
  positionIndex?: number;
  aiGenerated?: boolean;
}
