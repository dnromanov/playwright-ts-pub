import { BaseApi } from './BaseApi';
import { BaseEntity } from './entity/BaseEntity';
import { ProjectEntity } from './entity/ProjectEntity';

export type ProjectStatus = 'ACTIVE' | 'ARCHIVED';

class StatusFilter extends BaseEntity {
  constructor(
    public key: string,
    public operator: string,
    public value: string,
  ) {
    super();
  }
}

export class ProjectApi extends BaseApi {
  private static readonly PROJECT_ENDPOINT = '/api/v1/project';
  private static readonly PROJECTS_ENDPOINT = `${this.PROJECT_ENDPOINT}/all`;

  private static mapEntity(raw: unknown): ProjectEntity {
    return Object.assign(new ProjectEntity(), raw);
  }

  static async addProject(entity: ProjectEntity): Promise<ProjectEntity> {
    return this.postEntity(ProjectApi.PROJECT_ENDPOINT, entity, this.mapEntity);
  }

  static async getActiveProjectsList(): Promise<ProjectEntity[]> {
    return this.postAllEntities(
      ProjectApi.PROJECTS_ENDPOINT,
      [new StatusFilter('status', 'EQUAL', 'ACTIVE')],
      this.mapEntity,
    );
  }

  static async getArchivedProjectsList(): Promise<ProjectEntity[]> {
    return this.postAllEntities(
      ProjectApi.PROJECTS_ENDPOINT,
      [new StatusFilter('status', 'EQUAL', 'ARCHIVED')],
      this.mapEntity,
    );
  }

  /**
   * Searches projects by name within active or archived status.
   * Uses status EQUAL + name CONTAINS filters on /api/v1/project/all.
   * Returns matching projects, or an empty list if none are found.
   */
  static async doesProjectExist(name: string, status: ProjectStatus): Promise<ProjectEntity[]> {
    return this.postAllEntities(
      ProjectApi.PROJECTS_ENDPOINT,
      [
        new StatusFilter('status', 'EQUAL', status),
        new StatusFilter('name', 'CONTAINS', name),
      ],
      this.mapEntity,
    );
  }

  /** Archives a project ({@code POST /api/v1/project/{id}/archive}). */
  static async archiveProject(id: string | number): Promise<void> {
    const endpoint = `${ProjectApi.PROJECT_ENDPOINT}/${id}/archive`;
    console.info(`POST ${this.getBaseUrl()}${endpoint}`);
    const context = await this.createRequest();
    try {
      const response = await context.post(endpoint);
      if (!response.ok()) {
        throw new Error(
          `POST ${endpoint} failed: ${response.status()} ${await response.text()}`,
        );
      }
    } finally {
      await context.dispose();
    }
  }
}
