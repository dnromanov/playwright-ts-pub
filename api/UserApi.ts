import { BaseApi } from './BaseApi';
import { BaseEntity } from './entity/BaseEntity';
import { UserEntity, UserStatus } from './entity/UserEntity';

class FilterCriteria extends BaseEntity {
  constructor(
    public key: string,
    public operator: string,
    public value: string,
  ) {
    super();
  }
}

export class UserApi extends BaseApi {
  private static readonly USER_ENDPOINT = '/api/v1/user';
  private static readonly USERS_ENDPOINT = `${this.USER_ENDPOINT}/all`;
  private static readonly EXISTS_ENDPOINT = `${this.USER_ENDPOINT}/exists`;

  private static mapEntity(raw: unknown): UserEntity {
    return Object.assign(new UserEntity(), raw);
  }

  /** {@code POST /api/v1/user/exists} — boolean by email. */
  static async userExists(email: string): Promise<boolean> {
    console.info(`POST ${this.getBaseUrl()}${this.EXISTS_ENDPOINT} email=${email}`);
    const context = await this.createRequest();
    try {
      const response = await context.post(this.EXISTS_ENDPOINT, {
        data: { email },
      });
      await this.assertOk('POST', this.EXISTS_ENDPOINT, response);
      return (await response.json()) as boolean;
    } finally {
      await context.dispose();
    }
  }

  /**
   * Finds a user by exact email via {@code POST /api/v1/user/all}.
   * Tries without status, then ACTIVE → INACTIVE → INVITED.
   */
  static async findUserByEmail(email: string): Promise<UserEntity | null> {
    const statusPasses: Array<UserStatus | undefined> = [
      undefined,
      'ACTIVE',
      'INACTIVE',
      'INVITED',
    ];
    for (const status of statusPasses) {
      const filters: FilterCriteria[] = [
        new FilterCriteria('email', 'EQUAL', email),
      ];
      if (status) {
        filters.unshift(new FilterCriteria('status', 'EQUAL', status));
      }
      const found = await this.postAllEntities(
        this.USERS_ENDPOINT,
        filters,
        this.mapEntity,
      );
      if (found.length > 0) {
        return found[0];
      }
    }
    return null;
  }

  /**
   * Idempotent create/update by email.
   * Exists → PUT with id; missing → POST. Defaults per openapi-notes / codegen-rules.
   */
  static async addUser(entity: UserEntity): Promise<UserEntity> {
    if (!entity.email?.trim()) {
      throw new Error('UserApi.addUser requires email');
    }

    entity.type ??= 'INTERNAL';
    entity.isExternal ??= entity.type === 'EXTERNAL';
    entity.userProjects ??= [];
    entity.password ??= 'Autotest1!';
    entity.status ??= 'ACTIVE';
    entity.username ??= entity.email;
    entity.role ??= 'USER';

    const exists = await this.userExists(entity.email);
    if (exists) {
      const found = await this.findUserByEmail(entity.email);
      if (found?.id == null) {
        throw new Error(
          `UserApi.addUser: exists=true for ${entity.email} but /all returned no id`,
        );
      }
      entity.id = found.id;
      return this.putEntity(this.USER_ENDPOINT, entity, this.mapEntity);
    }

    return this.postEntity(this.USER_ENDPOINT, entity, this.mapEntity);
  }

  /** {@code DELETE /api/v1/user/{id}/unassign-all-projects} */
  static async unassignAllProjects(id: string | number): Promise<void> {
    await this.deleteEntity(
      `${this.USER_ENDPOINT}/${id}/unassign-all-projects`,
    );
  }

  /** {@code DELETE /api/v1/user/{id} — only reliable if never deactivated. */
  static async deleteUser(id: string | number): Promise<void> {
    await this.deleteEntity(`${this.USER_ENDPOINT}/${id}`);
  }
}
