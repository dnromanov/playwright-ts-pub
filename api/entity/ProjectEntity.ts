import { BaseEntity, TableColumnBinding } from './BaseEntity';

export class ProjectEntity extends BaseEntity {
  id?: string | null;
  creationDate?: string;
  name?: string;
  projectDescription?: string;
  projectWebsiteLink?: string;
  associatedBugTrackingSystemLink?: string;

  private static readonly TABLE_BINDINGS: Record<string, TableColumnBinding> = {
    name: { column: 'Project Name', required: true },
    projectDescription: { column: 'Description', required: false },
    projectWebsiteLink: { column: 'Official site', required: false },
    associatedBugTrackingSystemLink: {
      column: 'Bug tracker',
      required: false,
    },
  };

  static toEntity(row: Record<string, string>): ProjectEntity {
    return this.mapRowToEntity(row, ProjectEntity, this.TABLE_BINDINGS);
  }
}
