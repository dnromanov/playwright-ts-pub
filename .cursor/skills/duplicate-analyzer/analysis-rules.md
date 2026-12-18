# Analysis rules

Agent-applied rules for Duplicate Analyzer phases. Examples illustrate; apply project-wide.

## Units

| Kind | Fields |
|------|--------|
| Step unit | `action.raw` + `expected.outcome` (one unit). Optional: `template`, `slots`. |
| Precondition unit | `preconditions[].text` |

Order within a scenario: all preconditions in array order, then steps sorted by `sourceOrder` ascending.

## Semantic duplicate

Treat as duplicate when a reader would say both assert or perform the **same check / same outcome on the same subject**, even if wording differs.

**Stronger match:** same `template` and equal `slots` (when both present) → treat as duplicate only if subject/persona/instance also match.

**Not duplicate** when any of these differ in a material way:

- Login / role persona (`Admin` vs `User` vs `Lead` …)
- Named entity under test (user, project, template, release, …)
- Table row scope (`where '…' cell has 'X'` vs `'Y'`)
- Page/module under test when that changes the meaning of the check

## Phase 1 — Intra-scenario

1. Walk units in order; build clusters of semantic duplicates.
2. **Keeper** = first unit in the cluster.
3. Later units → proposed removal (phase `1`).
4. If a removable unit’s **action** is required for a later non-duplicate step:
   - Propose **merge**: fold action into the dependent step (`{keptAction}. {nextAction}`) or keep action-only on the dependency step.
   - Propose **omit expected** on that dependency step when the expected is the duplicated part.
   - Always add a **dependency note** (what later step needs this action).
   - In the report **Merge suggestion** field, emit the **complete** merged `action.raw` text (real phrases + concrete example values from the scenario). Never shorthand-only (“fold into…”, “omit container expected”).

## Phase 2 — Intra-bundle

1. After Phase 1 proposals, consider the **kept** units per scenario (as if Phase 1 removals already applied for comparison).
2. File order = `scenarios[]` order.
3. If the same logical unit appears in scenario A then B (A earlier): keeper in A; removal on B (phase `2`).
4. Different instance/persona → skip.
5. Same merge / dependency-note rules across scenarios when B needs the action for B-only later steps: prefer keeping a merged action on B without the duplicated expected, and note it — or keep B’s unit if merge would break B. Prefer merge+omit-expected when safe; otherwise mark “blocked — dependency” and do not remove without a note asking the user.

## Phase 3 — Automated scope mates

1. `projectId` / `scopeId` from JSON `source` (same for the bundle).
2. MCP `get_scope_test_cases` paginated on `bundle.mcpServer`.
3. `get_test_case_by_id` each; keep **Type = Automated** only.
4. Build units from Automated Preconditions + Steps (parse STEP JSON `description` / `expectedResult` when values are JSON).
5. Match normalized (post phase 1–2 kept) units → Automated units semantically.
6. Hits → removal on normalized scenario (phase `3`); keeper = Automated case id + title.
7. Persona/instance exceptions apply.

## Zero steps

If applying all checked removals leaves `steps.length === 0`:

- On Apply: set `source.status` to `Rejected`.
- Still emit the scenario in the deduped JSON.
- Still rewrite via API with Status Rejected.

## Deduped JSON phrase presentation (Apply)

When building `*.deduped.json`, reformat kept content to match normalize-testtrack-scenario:

1. **Preconditions — multi-entity creates:** intro + `- ` bullets inside `preconditions[].text` (newlines). Example:

```text
Via TestTrack API: Users with the following parameters are created:
- 'Ann' name, 'ann@example.com' email and 'User' TestTrack Role
- 'Ben' name, 'ben@example.com' email and 'User' TestTrack Role
```

2. **Expected — numbered checks:** `expected.outcome` uses `1. …\n2. …` (restart per step). Put **Expected** on its own line in reports/chat.

3. **Similar checks:** one numbered item + bullet sublist (listed users; repeated Search-icon checks; etc.).

4. After merges: rewrite remaining `expected.outcome` values so they still use numbered + bullet form (never collapse back to a single run-on sentence with `; ` entity lists).

Same rules as [../normalize-testtrack-scenario/phrase-templates.md](../normalize-testtrack-scenario/phrase-templates.md) and normalize **Expected formatting**.

## Output of analysis (in memory → report)
Each proposal:

```text
id: R001
phase: 1 | 2 | 3
scenarioTestCaseId / title
unitKind: precondition | step
sourceOrder or precondition index
action / expected (or precondition text)
keeper: where the kept copy lives
dependencyNote: optional
mergeSuggestion: optional
defaultCheckbox: checked
```
