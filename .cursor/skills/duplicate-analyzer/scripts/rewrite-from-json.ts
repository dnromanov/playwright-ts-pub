/**
 * Apply a NormalizedTestScenarioBundle JSON to live TestTrack cases via TestCaseApi.
 *
 * Before rewrite: GET each case and save originals under ../sourceScenarios/.
 *
 * Usage:
 *   npx ts-node --transpile-only .cursor/skills/duplicate-analyzer/scripts/rewrite-from-json.ts -- <jsonPath> [--source-normalize <normalizeJsonPath>] [--dry-run] [--no-version-bump] [--scenario <titleOrId>]
 *
 * Backup filenames use the normalize JSON's ddMMyyyy_HHmm(ss) stamp (not Apply clock time).
 */
import * as fs from 'fs';
import * as path from 'path';
import { TestCaseApi } from '../../../../api/TestCaseApi';
import { TestCaseEntity } from '../../../../api/entity/TestCaseEntity';
import { FieldInstanceEntity } from '../../../../api/entity/FieldInstanceEntity';
import { ApiAuthContext } from '../../../../api/auth/ApiAuthContext';

type NormalizedPrecondition = { text: string };
type NormalizedStep = {
  sourceOrder: number;
  action: { raw: string };
  expected: { outcome: string };
};
type NormalizedSource = {
  /** Required in normalize JSON — do not resolve via MCP. */
  projectId: number;
  /** Required in normalize JSON — do not resolve via MCP. */
  scopeId: number;
  /** Required in normalize JSON — do not resolve via MCP. */
  testCaseId: number;
  originalTitle?: string;
  type?: string;
  priority?: string;
  status?: string;
  references?: string[];
};
type NormalizedScenario = {
  title: string;
  intent: string;
  source: NormalizedSource;
  preconditions: NormalizedPrecondition[];
  steps: NormalizedStep[];
};
type NormalizedBundle = {
  schemaVersion: string;
  /** Path to the normalize-testtrack-scenario JSON this dedupe was built from. */
  sourceNormalizedPath?: string;
  mcpServer?: string;
  projectName?: string;
  scopeName?: string;
  folderPath?: string;
  scenarios: NormalizedScenario[];
};

type FieldDef = {
  id?: number;
  name?: string;
  type?: string;
};

type LoadedCase = {
  scenario: NormalizedScenario;
  entity: TestCaseEntity;
};

const TN_PREFIX = /^(T\d+_)/;
const SOURCE_SCENARIOS_DIR = path.resolve(__dirname, '..', 'sourceScenarios');

function stripTnPrefix(title: string): string {
  return title.replace(TN_PREFIX, '');
}

function extractPrefix(title: string): string | undefined {
  return title.match(TN_PREFIX)?.[1];
}

function formatPreconditions(preconditions: NormalizedPrecondition[]): string {
  return preconditions.map((p, i) => `${i + 1}. ${p.text}`).join('\n');
}

/** Leading stamp from normalize JSON basename: ddMMyyyy_HHmm or ddMMyyyy_HHmmss. */
const NORMALIZE_STAMP_RE = /^(\d{8}_\d{4,6})_/;

function extractNormalizeStamp(filePath: string): string {
  const base = path.basename(filePath);
  const match = base.match(NORMALIZE_STAMP_RE);
  if (!match) {
    throw new Error(
      `Cannot extract normalize stamp (ddMMyyyy_HHmm) from filename: ${base}. ` +
        `Expected a normalize-testtrack-scenario JSON name, or set sourceNormalizedPath / --source-normalize.`,
    );
  }
  return match[1];
}

function parseArgs(argv: string[]): {
  jsonPath: string;
  sourceNormalizePath?: string;
  dryRun: boolean;
  noVersionBump: boolean;
  scenarioFilter?: string;
} {
  const args = argv.slice(2).filter((a) => a !== '--');
  const dryRun = args.includes('--dry-run');
  const noVersionBump = args.includes('--no-version-bump');
  const scenarioIdx = args.indexOf('--scenario');
  const scenarioFilter =
    scenarioIdx >= 0 ? args[scenarioIdx + 1] : undefined;
  const sourceNormalizeIdx = args.indexOf('--source-normalize');
  const sourceNormalizePath =
    sourceNormalizeIdx >= 0 ? args[sourceNormalizeIdx + 1] : undefined;
  const reservedIdx = new Set<number>();
  if (scenarioIdx >= 0) {
    reservedIdx.add(scenarioIdx);
    reservedIdx.add(scenarioIdx + 1);
  }
  if (sourceNormalizeIdx >= 0) {
    reservedIdx.add(sourceNormalizeIdx);
    reservedIdx.add(sourceNormalizeIdx + 1);
  }
  const jsonPath = args.find(
    (a, i) => !a.startsWith('--') && !reservedIdx.has(i),
  );
  if (!jsonPath) {
    throw new Error(
      'Usage: .cursor/skills/duplicate-analyzer/scripts/rewrite-from-json.ts -- <jsonPath> [--source-normalize <normalizeJsonPath>] [--dry-run] [--no-version-bump] [--scenario <titleOrId>]',
    );
  }
  return { jsonPath, sourceNormalizePath, dryRun, noVersionBump, scenarioFilter };
}

function findDefinition(
  defs: FieldDef[],
  name: string,
  type: string,
): FieldDef | undefined {
  const byName = defs.find((d) => d.name?.toLowerCase() === name.toLowerCase());
  if (byName) return byName;
  return defs.find((d) => d.type === type);
}

function setScalarField(
  entity: TestCaseEntity,
  defs: FieldDef[],
  name: string,
  type: string,
  value: string | undefined,
): void {
  if (value == null || value === '') return;
  const def = findDefinition(defs, name, type);
  if (!def?.id) {
    console.warn(`Skipping ${name}: no field definition on template`);
    return;
  }
  const instances = entity.fieldInstances ?? (entity.fieldInstances = []);
  const existing = instances.find((fi) => fi.fieldDefinitionId === def.id);
  if (existing) {
    existing.value = value;
    return;
  }
  const created = Object.assign(new FieldInstanceEntity(), {
    fieldDefinitionId: def.id,
    value,
  });
  instances.push(created);
}

function replaceSteps(
  entity: TestCaseEntity,
  defs: FieldDef[],
  steps: NormalizedStep[],
): void {
  const def = findDefinition(defs, 'Step', 'STEP');
  if (!def?.id) {
    throw new Error('Template has no Step field definition');
  }
  const instances = entity.fieldInstances ?? (entity.fieldInstances = []);
  entity.fieldInstances = instances.filter(
    (fi) => fi.fieldDefinitionId !== def.id,
  );
  const ordered = [...steps].sort((a, b) => a.sourceOrder - b.sourceOrder);
  for (let i = 0; i < ordered.length; i++) {
    const step = ordered[i];
    entity.fieldInstances.push(
      Object.assign(new FieldInstanceEntity(), {
        fieldDefinitionId: def.id,
        value: JSON.stringify({
          description: step.action.raw,
          expectedResult: step.expected.outcome,
          order: i + 1,
        }),
      }),
    );
  }
}

function applyScenarioToEntity(
  entity: TestCaseEntity,
  scenario: NormalizedScenario,
): void {
  const defs = (entity.template?.fieldDefinitions ?? []) as FieldDef[];
  entity.name = scenario.title;
  entity.originalName = stripTnPrefix(scenario.title);
  const prefix = extractPrefix(scenario.title);
  if (prefix) entity.prefix = prefix;
  else delete entity.prefix;

  setScalarField(entity, defs, 'Summary', 'SUMMARY', scenario.intent);
  setScalarField(
    entity,
    defs,
    'Preconditions',
    'PRECONDITIONS',
    formatPreconditions(scenario.preconditions),
  );
  setScalarField(entity, defs, 'Type', 'DROPDOWN_TYPE', scenario.source.type);
  setScalarField(
    entity,
    defs,
    'Priority',
    'DROPDOWN_PRIORITY',
    scenario.source.priority,
  );
  setScalarField(
    entity,
    defs,
    'Status',
    'DROPDOWN_STATUS',
    scenario.source.status,
  );
  const refs = scenario.source.references?.filter(Boolean).join(', ');
  setScalarField(entity, defs, 'References', 'REFERENCES', refs);
  replaceSteps(entity, defs, scenario.steps);
}

function matchesFilter(
  scenario: NormalizedScenario,
  filter: string | undefined,
): boolean {
  if (!filter) return true;
  if (/^\d+$/.test(filter)) {
    return scenario.source.testCaseId === Number(filter);
  }
  return scenario.title.toLowerCase().includes(filter.toLowerCase());
}

function requireSourceIds(scenario: NormalizedScenario): void {
  const { testCaseId, projectId, scopeId } = scenario.source;
  if (
    typeof testCaseId !== 'number' ||
    typeof projectId !== 'number' ||
    typeof scopeId !== 'number'
  ) {
    throw new Error(
      `Scenario "${scenario.title}" missing source.projectId, source.scopeId, or source.testCaseId in JSON (re-run normalize-testtrack-scenario)`,
    );
  }
}

function resolveSharedFolderId(loaded: LoadedCase[]): number {
  const folderIds = loaded.map((item) => item.entity.folderId);
  if (folderIds.some((id) => typeof id !== 'number')) {
    throw new Error(
      'One or more cases from getTestCaseById have no folderId; cannot name sourceScenarios backup',
    );
  }
  const unique = [...new Set(folderIds as number[])];
  if (unique.length !== 1) {
    throw new Error(
      `Selected cases span multiple folderIds (${unique.join(', ')}); expected one normalized folder`,
    );
  }
  return unique[0];
}

function buildBackupFileName(
  folderId: number,
  selected: NormalizedScenario[],
  normalizeStamp: string,
): string {
  const singleCaseSuffix =
    selected.length === 1 ? `_${selected[0].source.testCaseId}` : '';
  const base = `${normalizeStamp}_${folderId}${singleCaseSuffix}`;
  let fileName = `${base}.json`;
  let fullPath = path.join(SOURCE_SCENARIOS_DIR, fileName);
  if (!fs.existsSync(fullPath)) {
    return fileName;
  }
  for (let n = 2; n < 1000; n++) {
    fileName = `${base}_${n}.json`;
    fullPath = path.join(SOURCE_SCENARIOS_DIR, fileName);
    if (!fs.existsSync(fullPath)) {
      return fileName;
    }
  }
  throw new Error(
    `Too many backup collisions for normalize stamp ${normalizeStamp} folderId=${folderId}`,
  );
}

function resolveNormalizePathForBackup(
  bundle: NormalizedBundle,
  rewriteJsonPath: string,
  cliSourceNormalize?: string,
): string {
  if (cliSourceNormalize) {
    return path.resolve(cliSourceNormalize);
  }
  if (bundle.sourceNormalizedPath) {
    return path.resolve(bundle.sourceNormalizedPath);
  }
  const base = path.basename(rewriteJsonPath);
  if (!base.includes('.deduped.') && NORMALIZE_STAMP_RE.test(base)) {
    return path.resolve(rewriteJsonPath);
  }
  throw new Error(
    'Backup naming needs the normalize JSON path: set bundle.sourceNormalizedPath on the deduped JSON, or pass --source-normalize <path>',
  );
}

function writeSourceScenariosBackup(
  loaded: LoadedCase[],
  sourceNormalizedPath: string,
): string {
  fs.mkdirSync(SOURCE_SCENARIOS_DIR, { recursive: true });
  const folderId = resolveSharedFolderId(loaded);
  const scenarios = loaded.map((item) => item.scenario);
  const normalizeStamp = extractNormalizeStamp(sourceNormalizedPath);
  const fileName = buildBackupFileName(folderId, scenarios, normalizeStamp);
  const fullPath = path.join(SOURCE_SCENARIOS_DIR, fileName);

  const body = {
    savedAt: new Date().toISOString(),
    sourceNormalizedPath,
    folderId,
    cases: loaded.map((item) => JSON.parse(JSON.stringify(item.entity))),
  };
  fs.writeFileSync(fullPath, `${JSON.stringify(body, null, 2)}\n`, 'utf8');
  console.info(
    `Saved original scenarios backup: ${fullPath} (normalizeStamp=${normalizeStamp})`,
  );
  return fullPath;
}

async function fetchOriginals(
  selected: NormalizedScenario[],
): Promise<LoadedCase[]> {
  const loaded: LoadedCase[] = [];
  for (const scenario of selected) {
    requireSourceIds(scenario);
    const { testCaseId, projectId } = scenario.source;
    const entity = await TestCaseApi.getTestCaseById(testCaseId, projectId);
    loaded.push({ scenario, entity });
    console.info(
      `Fetched original testCaseId=${testCaseId} name="${entity.name}" folderId=${entity.folderId}`,
    );
  }
  return loaded;
}

async function rewriteLoaded(
  item: LoadedCase,
  opts: { dryRun: boolean; noVersionBump: boolean },
): Promise<void> {
  const { scenario, entity } = item;
  const { testCaseId, projectId, scopeId } = scenario.source;
  // GET may return projectId: null; OpenAPI requires it on TestCaseDto.
  entity.projectId = projectId;
  applyScenarioToEntity(entity, scenario);

  if (opts.dryRun) {
    console.info(
      `[dry-run] would update testCaseId=${testCaseId} name="${entity.name}" steps=${scenario.steps.length}`,
    );
    return;
  }

  const updated = await TestCaseApi.updateTestCase(entity, scopeId);
  console.info(
    `Updated testCaseId=${updated.id} name="${updated.name}" version=${updated.version}`,
  );

  if (!opts.noVersionBump) {
    await TestCaseApi.incrementTestCaseVersion(testCaseId, projectId);
    console.info(`Bumped version for testCaseId=${testCaseId}`);
  }
}

async function main(): Promise<void> {
  const { jsonPath, sourceNormalizePath, dryRun, noVersionBump, scenarioFilter } =
    parseArgs(process.argv);
  const resolved = path.resolve(jsonPath);
  const bundle = JSON.parse(
    fs.readFileSync(resolved, 'utf8'),
  ) as NormalizedBundle;

  if (!Array.isArray(bundle.scenarios) || bundle.scenarios.length === 0) {
    throw new Error('Bundle has no scenarios');
  }

  const selected = bundle.scenarios.filter((s) =>
    matchesFilter(s, scenarioFilter),
  );
  if (selected.length === 0) {
    throw new Error(`No scenarios matched filter: ${scenarioFilter}`);
  }

  const normalizePathForBackup = resolveNormalizePathForBackup(
    bundle,
    resolved,
    sourceNormalizePath,
  );

  console.info(
    `Rewriting ${selected.length}/${bundle.scenarios.length} scenario(s) from ${resolved}` +
      (dryRun ? ' (dry-run)' : '') +
      (noVersionBump ? ' (no version bump)' : ''),
  );
  console.info(`Backup stamp sourced from normalize JSON: ${normalizePathForBackup}`);

  const failures: string[] = [];
  try {
    const loaded = await fetchOriginals(selected);
    const backupPath = writeSourceScenariosBackup(
      loaded,
      normalizePathForBackup,
    );
    console.info(`Backup complete (${backupPath}); proceeding to rewrite`);

    for (const item of loaded) {
      try {
        await rewriteLoaded(item, { dryRun, noVersionBump });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        failures.push(
          `${item.scenario.source.testCaseId} "${item.scenario.title}": ${message}`,
        );
        console.error(
          `Failed testCaseId=${item.scenario.source.testCaseId}: ${message}`,
        );
      }
    }
  } finally {
    ApiAuthContext.clear();
  }

  if (failures.length > 0) {
    console.error(`Finished with ${failures.length} failure(s):`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exitCode = 1;
  } else {
    console.info('All selected scenarios rewritten successfully');
  }
}

main().catch((err) => {
  console.error(err);
  ApiAuthContext.clear();
  process.exitCode = 1;
});
