# Field mapping: NormalizedTestScenario → TestCaseDto

Apply after `TestCaseApi.getTestCaseById`. Mutate the returned entity, then `updateTestCase`.

## Zero-step / Rejected

When Duplicate Analyzer leaves a scenario with **no steps**:

- Deduped JSON must set `source.status` to `Rejected`.
- On PUT: set Status field to `Rejected`; emit **no** STEP field instances (remove all Step instances).
- Still send Summary / Preconditions / Type / Priority / References / name as in the deduped JSON.

## Deduped JSON → API body

Before PUT, the Apply step must leave `*.deduped.json` in normalize presentation form:

- `preconditions[].text` — multi-entity creates as intro + `- ` bullets (newlines inside the string)
- `steps[].expected.outcome` — `1. …` / `2. …` on new lines; similar checks as `- ` sublists

`formatPreconditions` only prefixes `1. ` / `2. ` for the TestTrack Preconditions **field** (array items). It must **not** flatten or join entity bullets into semicolon lists.

`expected.outcome` is copied into STEP `expectedResult` **verbatim** (including numbered lines and bullets).

## Title / name

```ts
const TN_PREFIX = /^(T\d+_)/;

function stripTnPrefix(title: string): string {
  return title.replace(TN_PREFIX, '');
}

function extractPrefix(title: string): string | undefined {
  return title.match(TN_PREFIX)?.[1];
}

entity.projectId = scenario.source.projectId; // GET often returns null
entity.name = scenario.title; // max 200 chars
entity.originalName = stripTnPrefix(scenario.title);
const prefix = extractPrefix(scenario.title);
if (prefix) entity.prefix = prefix;
else delete entity.prefix;
```

Do **not** write `source.originalTitle` back as `name` — that is the pre-normalize MCP title for provenance only.

## Locate field definitions

Use `entity.template?.fieldDefinitions` from GET:

| Logical field | Match (case-insensitive) |
|---------------|--------------------------|
| Type | `name === "Type"` or type `DROPDOWN_TYPE` |
| Priority | `name === "Priority"` or type `DROPDOWN_PRIORITY` |
| Status | `name === "Status"` or type `DROPDOWN_STATUS` |
| References | `name === "References"` or type `REFERENCES` |
| Summary | `name === "Summary"` or type `SUMMARY` |
| Preconditions | `name === "Preconditions"` or type `PRECONDITIONS` |
| Step | `name === "Step"` or type `STEP` |

`fieldInstances[].fieldDefinitionId` must equal `fieldDefinitions[].id`.

## Scalar prose / dropdown fields

Format:

```ts
function formatPreconditions(preconditions: { text: string }[]): string {
  // preconditions[].text may already include newline + "- " entity bullets
  return preconditions.map((p, i) => `${i + 1}. ${p.text}`).join('\n');
}
```

- **Summary** ← `scenario.intent` (already includes `[not_automatable] ` when present)
- **Preconditions** ← `formatPreconditions(scenario.preconditions)` (preserve embedded bullet sublists)
- **Type** ← `source.type`
- **Priority** ← `source.priority`
- **Status** ← `source.status`
- **References** ← `source.references.join(', ')` (e.g. `TT-20`)

Update the existing `FieldInstanceEntity` with that `fieldDefinitionId` when present (keep instance `id`). If missing, append `{ fieldDefinitionId, value }` without `id`.

Plain text only — no markdown/HTML tables (same rule as normalize). Numbered expected checks and `- ` bullet sublists inside `expected.outcome` are allowed and must be written through as-is.

## STEP field instances

MCP/API store each step as a **separate** field instance sharing the same Step `fieldDefinitionId`. Value is a JSON string:

```json
{"description":"<action.raw>","expectedResult":"<expected.outcome>","order":1}
```

`order` is **1-based** and must match step index in the array after sorting by `sourceOrder` ascending.

Rewrite algorithm:

1. Find Step `fieldDefinitionId` from template definitions.
2. Remove **all** current instances with that `fieldDefinitionId` from `entity.fieldInstances`.
3. Append one new instance per normalized step (no instance `id`):

```ts
const steps = [...scenario.steps].sort((a, b) => a.sourceOrder - b.sourceOrder);
for (let i = 0; i < steps.length; i++) {
  fieldInstances.push({
    fieldDefinitionId: stepDefId,
    value: JSON.stringify({
      description: steps[i].action.raw,
      expectedResult: steps[i].expected.outcome,
      order: i + 1,
    }),
  });
}
```

Do **not** use CSV `[1]` markers inside STEP JSON — those are import-CSV only. API uses structured STEP values.

## Preserve

Leave unchanged unless mapping above sets them:

- `id`, `projectId`, `folderId`, `version` (version bump is a separate API call)
- `template`, `files`, `positionIndex`, `aiGenerated`, `testRunInfoDtoList`
- Any field instance whose definition is not in the mapping table

## Ids required for API calls

All three ids are **required on every scenario `source` in the JSON** (normalize schema).
Do not look them up via MCP or by project/scope name.

| Call | Ids (from JSON `source` only) |
|------|-----|
| `getTestCaseById` | `testCaseId`, `projectId` — also used to build the `sourceScenarios/` backup before rewrite |
| `updateTestCase` | full entity + query `testScopeId` = `scopeId` |
| `incrementTestCaseVersion` | `testCaseId`, `projectId` |

`folderId` for the backup filename comes from the **GET** response (`entity.folderId`), not from the normalize JSON.

Example from a normalize bundle JSON (`reports/<ddMMyyyy>/ddMMyyyy_HHmm_<runSlug>.json`):

```json
"source": {
  "projectId": 24190,
  "scopeId": 22996,
  "testCaseId": 105206,
  "originalTitle": "T1_Admin can access Users List from Administration Panel",
  ...
}
```

Backup naming (under `sourceScenarios/`):

- Stamp = leading `ddMMyyyy_HHmm` / `ddMMyyyy_HHmmss` from the **normalize** JSON basename (not Apply clock time, not the `.deduped.json` / analysis-report stamp)
- Several scenarios: `{normalizeStamp}_{folderId}.json`
- One scenario: `{normalizeStamp}_{folderId}_{testCaseId}.json`
- Collision: `{normalizeStamp}_{folderId}_2.json`, … Deduped JSON must set `sourceNormalizedPath` to the normalize file (or pass `--source-normalize`)

Analysis reports land under `reports/<ddMMyyyy>/` as `ddMMyyyy_HHmm_{runSlug}.deduped.md` (see [report-template.md](report-template.md)). Apply writes `ddMMyyyy_HHmm_{runSlug}.deduped.json` (same stem; only `.deduped` postfix on both) into that same dated folder — not under `.ai/normalized/`. CSV emit is **DISABLED** (layout rules in normalize `csv-format.md` retained).
