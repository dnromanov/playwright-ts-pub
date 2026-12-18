import { BaseApi } from './BaseApi';
import { TestCaseEntity } from './entity/TestCaseEntity';

/**
 * TestTrack test case REST client.
 *
 * @see PUT /api/v1/testcases
 * @see PUT /api/v1/testcases/{id}/version
 */
export class TestCaseApi extends BaseApi {
  private static readonly ENDPOINT = '/api/v1/testcases';

  private static mapEntity(raw: unknown): TestCaseEntity {
    return Object.assign(new TestCaseEntity(), raw);
  }

  /**
   * Retrieves a test case by id.
   * Requires {@code projectId} query parameter.
   */
  static async getTestCaseById(
    id: number,
    projectId: number,
  ): Promise<TestCaseEntity> {
    return this.getEntity(
      `${TestCaseApi.ENDPOINT}/${id}?projectId=${projectId}`,
      this.mapEntity,
    );
  }

  /**
   * Updates a test case by id ({@code TestCaseDto} body).
   * Requires {@code testScopeId} query parameter.
   */
  static async updateTestCase(
    entity: TestCaseEntity,
    testScopeId: number,
  ): Promise<TestCaseEntity> {
    return this.putEntity(
      `${TestCaseApi.ENDPOINT}?testScopeId=${testScopeId}`,
      entity,
      this.mapEntity,
    );
  }

  /**
   * Increments the test case version by one. No request body.
   */
  static async incrementTestCaseVersion(
    id: number,
    projectId: number,
  ): Promise<void> {
    return this.putNoContent(
      `${TestCaseApi.ENDPOINT}/${id}/version?projectId=${projectId}`,
    );
  }
}
