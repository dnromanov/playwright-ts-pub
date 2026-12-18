import {
  request as playwrightRequest,
  APIRequestContext,
  APIResponse,
} from '@playwright/test';
import { ApiAuthContext } from './auth/ApiAuthContext';
import { BaseEntity } from './entity/BaseEntity';
import { TestConfig } from '../config/TestConfig';

interface PageResponse {
  content?: unknown[];
  last?: boolean;
  totalPages?: number;
  number?: number;
}

type EntityMapper<E extends BaseEntity> = (raw: unknown) => E;

/**
 * Base REST API client. Subclasses define the resource endpoint and response entity type.
 *
 * Authenticated requests use {@code Authorization: Bearer <token>} from {@link ApiAuthContext}.
 */
export abstract class BaseApi {
  protected static getBaseUrl(): string {
    return TestConfig.getApiBaseUrl();
  }

  protected static async createRequest(): Promise<APIRequestContext> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };

    const token = await this.resolveAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return playwrightRequest.newContext({
      baseURL: this.getBaseUrl(),
      extraHTTPHeaders: headers,
      ignoreHTTPSErrors: true,
    });
  }

  protected static async resolveAccessToken(): Promise<string> {
    return ApiAuthContext.getAccessToken();
  }

  /** Throws when the HTTP response is not OK (status outside 200–299). */
  protected static async assertOk(
    method: string,
    endpoint: string,
    response: APIResponse,
  ): Promise<void> {
    if (!response.ok()) {
      throw new Error(
        `${method} ${endpoint} failed: ${response.status()} ${await response.text()}`,
      );
    }
  }

  static async getEntity<E extends BaseEntity>(
    endpoint: string,
    mapEntity: EntityMapper<E>,
  ): Promise<E> {
    console.info(`GET ${this.getBaseUrl()}${endpoint}`);
    const context = await this.createRequest();
    try {
      const response = await context.get(endpoint);
      await this.assertOk('GET', endpoint, response);
      return mapEntity(await response.json());
    } finally {
      await context.dispose();
    }
  }

  static async getEntities<E extends BaseEntity>(
    endpoint: string,
    mapEntity: EntityMapper<E>,
    page = 0,
    size = this.getPageSize(),
  ): Promise<E[]> {
    console.info(`GET ${this.getBaseUrl()}${endpoint} page=${page} size=${size}`);
    const response = await this.getEntitiesResponse(endpoint, page, size);
    return this.extractContent(response, mapEntity);
  }

  static async getAllEntities<E extends BaseEntity>(
    endpoint: string,
    mapEntity: EntityMapper<E>,
  ): Promise<E[]> {
    return this.fetchAllPages(
      (page, size) => this.getEntitiesResponse(endpoint, page, size),
      mapEntity,
    );
  }

  static async postEntity<E extends BaseEntity>(
    endpoint: string,
    entity: BaseEntity,
    mapEntity: EntityMapper<E>,
  ): Promise<E> {
    console.info(`POST ${this.getBaseUrl()}${endpoint} body=${entity.toJson()}`);
    const context = await this.createRequest();
    try {
      const response = await context.post(endpoint, { data: entity });
      await this.assertOk('POST', endpoint, response);
      return mapEntity(await response.json());
    } finally {
      await context.dispose();
    }
  }

  static async postEntities<E extends BaseEntity>(
    endpoint: string,
    entities: BaseEntity[],
    mapEntity: EntityMapper<E>,
    page = 0,
    size = this.getPageSize(),
  ): Promise<E[]> {
    console.info(
      `POST ${this.getBaseUrl()}${endpoint} page=${page} size=${size} body=${BaseEntity.toJson(entities)}`,
    );
    const response = await this.postEntitiesResponse(endpoint, entities, page, size);
    return this.extractContent(response, mapEntity);
  }

  static async postAllEntities<E extends BaseEntity>(
    endpoint: string,
    entities: BaseEntity[],
    mapEntity: EntityMapper<E>,
  ): Promise<E[]> {
    return this.fetchAllPages(
      (page, size) => this.postEntitiesResponse(endpoint, entities, page, size),
      mapEntity,
    );
  }

  static async patchEntity<E extends BaseEntity>(
    endpoint: string,
    entity: BaseEntity,
    mapEntity: EntityMapper<E>,
  ): Promise<E> {
    console.info(`PATCH ${this.getBaseUrl()}${endpoint} body=${entity.toJson()}`);
    const context = await this.createRequest();
    try {
      const response = await context.patch(endpoint, { data: entity });
      await this.assertOk('PATCH', endpoint, response);
      return mapEntity(await response.json());
    } finally {
      await context.dispose();
    }
  }

  static async putEntity<E extends BaseEntity>(
    endpoint: string,
    entity: BaseEntity,
    mapEntity: EntityMapper<E>,
  ): Promise<E> {
    console.info(`PUT ${this.getBaseUrl()}${endpoint} body=${entity.toJson()}`);
    const context = await this.createRequest();
    try {
      const response = await context.put(endpoint, { data: JSON.parse(entity.toJson()) });
      await this.assertOk('PUT', endpoint, response);
      return mapEntity(await response.json());
    } finally {
      await context.dispose();
    }
  }

  /**
   * PUT with no request body (e.g. version bump).
   */
  static async putNoContent(endpoint: string): Promise<void> {
    console.info(`PUT ${this.getBaseUrl()}${endpoint}`);
    const context = await this.createRequest();
    try {
      const response = await context.put(endpoint);
      await this.assertOk('PUT', endpoint, response);
    } finally {
      await context.dispose();
    }
  }

  static async deleteEntity(endpoint: string): Promise<void> {
    console.info(`DELETE ${this.getBaseUrl()}${endpoint}`);
    const context = await this.createRequest();
    try {
      const response = await context.delete(endpoint);
      await this.assertOk('DELETE', endpoint, response);
    } finally {
      await context.dispose();
    }
  }

  protected static getPageSize(): number {
    return TestConfig.getApiPageSize();
  }

  private static async getEntitiesResponse(
    endpoint: string,
    page: number,
    size: number,
  ): Promise<PageResponse> {
    const context = await this.createRequest();
    try {
      const response = await context.get(endpoint, {
        params: { page: String(page), size: String(size) },
      });
      await this.assertOk('GET', endpoint, response);
      return (await response.json()) as PageResponse;
    } finally {
      await context.dispose();
    }
  }

  private static async postEntitiesResponse(
    endpoint: string,
    entities: BaseEntity[],
    page: number,
    size: number,
  ): Promise<PageResponse> {
    const context = await this.createRequest();
    try {
      const response = await context.post(endpoint, {
        data: JSON.parse(BaseEntity.toJson(entities)),
        params: { page: String(page), size: String(size) },
      });
      await this.assertOk('POST', endpoint, response);
      return (await response.json()) as PageResponse;
    } finally {
      await context.dispose();
    }
  }

  private static async fetchAllPages<E extends BaseEntity>(
    pageFetcher: (page: number, size: number) => Promise<PageResponse>,
    mapEntity: EntityMapper<E>,
  ): Promise<E[]> {
    const allEntities: E[] = [];
    let page = 0;
    const pageSize = this.getPageSize();
    let hasMorePages = true;

    while (hasMorePages) {
      const response = await pageFetcher(page, pageSize);
      const pageEntities = this.extractContent(response, mapEntity);
      allEntities.push(...pageEntities);
      hasMorePages = !this.isLastPage(response, mapEntity);
      page++;
      console.info(
        `Fetched page ${page} (${pageEntities.length} items, total so far: ${allEntities.length})`,
      );
    }

    return allEntities;
  }

  private static extractContent<E extends BaseEntity>(
    response: PageResponse,
    mapEntity: EntityMapper<E>,
  ): E[] {
    const entities = response.content ?? [];
    return entities.map((raw) => mapEntity(raw));
  }

  private static isLastPage<E extends BaseEntity>(
    response: PageResponse,
    mapEntity: EntityMapper<E>,
  ): boolean {
    if (typeof response.last === 'boolean') {
      return response.last;
    }

    if (response.totalPages == null || response.number == null) {
      return this.extractContent(response, mapEntity).length === 0;
    }

    return response.number >= response.totalPages - 1;
  }
}
