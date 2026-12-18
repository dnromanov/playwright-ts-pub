import { expect, test } from '@playwright/test';
import { ProjectApi } from '../../api/ProjectApi';
import { ProjectEntity } from '../../api/entity/ProjectEntity';
import { ApiAuthContext } from '../../api/auth/ApiAuthContext';

const PROJECT_NAME_RETRY_LIMIT = 3;
const RANDOM_SUFFIX_LENGTH = 8;
const RANDOM_SUFFIX_ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

function randomSuffix(): string {
  let result = '';
  for (let i = 0; i < RANDOM_SUFFIX_LENGTH; i++) {
    result +=
      RANDOM_SUFFIX_ALPHABET[Math.floor(Math.random() * RANDOM_SUFFIX_ALPHABET.length)];
  }
  return result;
}

async function projectNameExists(name: string): Promise<boolean> {
  const activeMatches = await ProjectApi.doesProjectExist(name, 'ACTIVE');
  if (activeMatches.length > 0) {
    return true;
  }
  const archivedMatches = await ProjectApi.doesProjectExist(name, 'ARCHIVED');
  return archivedMatches.length > 0;
}

test.afterEach(() => {
  ApiAuthContext.clear();
});

test('Create a project and verify it exists via API', async () => {
  const entity = ProjectEntity.toEntity({
    'Project Name': 'ApiCreateDraft',
    Description: 'Created by draft',
    'Official site': 'some.site.com',
    'Bug tracker': 'bugTracker',
  });

  let uniqueName: string | undefined;

  for (let attempt = 1; attempt <= PROJECT_NAME_RETRY_LIMIT; attempt++) {
    const suffix = randomSuffix();
    const candidate = `${entity.name}_${suffix}`;
    if (await projectNameExists(candidate)) {
      console.info(
        `Project name "${candidate}" already exists (attempt ${attempt}/${PROJECT_NAME_RETRY_LIMIT})`,
      );
      continue;
    }
    uniqueName = candidate;
    entity.name = uniqueName;
    break;
  }

  expect(uniqueName, 'unused project name').toBeTruthy();

  const created = await ProjectApi.addProject(entity);
  console.info(`Created project "${uniqueName}" with id=${created.id}`);

  const found = await ProjectApi.doesProjectExist(uniqueName!, 'ACTIVE');
  expect(found.length).toBeGreaterThan(0);
});
