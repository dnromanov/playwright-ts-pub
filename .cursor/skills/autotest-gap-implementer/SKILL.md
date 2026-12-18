---
name: autotest-gap-implementer
description: >-
  Autotest Gap Implementer: reads an autotest-gap-analyzer .inventory.json,
  proposes TypeScript for Missing/Partial symbols in an approval MD under
  reports/{ddMMyyyy}/, and after user approval writes/patches ui/ api/ support/
  using ui-map relations, existing repo code (ui/api/support/tests), OpenAPI,
  and Playwright MCP live UI when needed (never pre-existing yml as reference;
  new yml only on Apply if inconsistent or capturing a new entity). Use when
  the user asks to implement gap inventory symbols or apply an
  autotest-gap-analyzer report.
disable-model-invocation: true
---

# Autotest Gap Implementer

## Goal

Turn **Missing** / **Partial** inventory items into TypeScript building blocks
(pages, modules, controls, uiMethods, APIs, entities), including
`purpose: "cleanup"` apiMethods (delete / deactivate / archive). Approval MD
first; write sources only on **approve**.

## Required input

Path to an **autotest-gap-analyzer** `*.inventory.json` (schema
[../autotest-gap-analyzer/inventory-schema.json](../autotest-gap-analyzer/inventory-schema.json)).

### Source location

| | |
|--|--|
| **Producer** | `autotest-gap-analyzer` |
| **Root** | `.cursor/skills/autotest-gap-analyzer/reports/` |
| **Layout** | `reports/<ddMMyyyy>/{stem}.inventory.json` (stem = deduped basename without `.deduped`) |
| **Postfix** | **`.inventory`** (required) — pair MD is same stem `.inventory.md` |

### Resolve when the user gives only a filename (or partial name)

Filenames begin with **`{ddMMyyyy}_`** (from the upstream stem). That prefix is the reports **date subfolder**.

1. If the argument is an absolute/relative path that exists → use it.
2. Else parse the leading `ddMMyyyy` from the basename (digits before the first `_`). Example: `09102026_153513_…-view-all-users.inventory.json` → folder `09102026` (9 Oct 2026).
3. If the name has no skill postfix, append `.inventory.json` (or `.inventory` then `.json`).
4. Resolve to `.cursor/skills/autotest-gap-analyzer/reports/<ddMMyyyy>/<basename>` (must be `*.inventory.json`).
5. If that path is missing, stop and ask — do **not** scan other date folders or other skills’ `reports/`.
6. Do **not** look under `normalize-testtrack-scenario/reports`, `duplicate-analyzer/reports`, `autotest-gap-implementer/reports`, repo-root `reports/`, or `.ai/` unless the user gave an explicit path there.
7. If the name has no leading `ddMMyyyy_`, ask for a full path or a correctly prefixed filename.

## Modes

| Mode | When | Allowed |
|------|------|---------|
| **Analyze** | Default | Resolve via ui-map + repo + OpenAPI + live UI as needed; write approval MD; no TS/yml writes |
| **Apply** | User approves the report | Create/patch TS; optional run-scoped yml under `*.implement.snapshots/`; write `.implement.applied.md`; delete that snapshots folder |

## Checklist — Analyze

```
- [ ] 1. Parse inventory.json; validate schemaVersion (**1.1.0** or **1.2.0**) and items
- [ ] 2. Filter status missing|partial (include `purpose: "cleanup"`); skip ready|out_of_scope
- [ ] 3. Group by file / dependency order (codegen-rules.md)
- [ ] 4. For each UI symbol: ui-map → ui/support/tests → live MCP when missing/inconsistent
        (see codegen-rules **Live-evidence gate** + **Targeted live open**)
- [ ] 4b. Every new/changed control locator in `.implement.md` cites live MCP
        (selector + observation) or is **Blocked** — no PrimeNG guesses
- [ ] 5. For each API symbol: api/ + tests/ → OpenAPI / openapi-notes (never invent)
- [ ] 5b. Each create-style `add*` has an **Upsert audit** row (lookup key, exists path,
        update verb, restore-if-archived or Blocked) — codegen-rules
- [ ] 6. Do not use existing *.yml / .playwright-mcp/*.yml as references
- [ ] 7. Derive stem; write reports/<ddMMyyyy>/{stem}.implement.md; mark Blocked where unresolved
- [ ] 8. Chat: report path + selected counts; wait for approve
```

## Checklist — Apply

```
- [ ] 1. Read approved report; keep only checked non-blocked items
- [ ] 2. Extend ControlPattern / control classes if required by checked items
- [ ] 3. Write entities → apis → apiMethods → pages → modules → controls → uiMethods
- [ ] 4. Register new pages/modules on TestContext
- [ ] 5. Write new yml under `{stem}.implement.snapshots/` only if inconsistent or new entity; reuse once-per-Apply-launch per screen
- [ ] 6. **Post-Apply locator smoke** per [post-apply-smoke.md](post-apply-smoke.md):
        each new `locatorSpec` / key control resolves (visible or count ≥ 1); record in applied MD
- [ ] 7. Write `{stem}.implement.applied.md`; **delete** `{stem}.implement.snapshots/`; chat summary
```
## Reports date folder (source stem — not today)

**Always** write under `reports/<ddMMyyyy>/` where `ddMMyyyy` is the **leading date from the source filename / stem** (digits before the first `_`), **not** the calendar date of the Analyze/Apply run.

Example: source `09102026_153513_…-view-all-users.inventory.json` run on 11 Oct 2026 → still `reports/09102026/…`, never `reports/11102026/` just because today is the 11th.

## Output paths

`.cursor/skills/autotest-gap-implementer/reports/<ddMMyyyy>/{stem}.implement.md`
`.cursor/skills/autotest-gap-implementer/reports/<ddMMyyyy>/{stem}.implement.applied.md`

**Naming:**

- Take the **source** basename, drop `.json` / `.md`, strip trailing skill postfixes (repeat until none match): **`.implement`**, **`.applied`**, **`.inventory`**, **`.deduped`**. That string is the **stem** — keep it as-is (including the upstream `ddMMyyyy_HHmm` / `ddMMyyyy_HHmmss` already in the name).
- This skill’s artifact postfix is **`.implement`** (parallel to `.deduped` / `.inventory`):
  - Analyze approval: **`{stem}.implement.md`**
  - After Apply: **`{stem}.implement.applied.md`** (same stem; add `.applied` before `.md`)
- Do **not** prepend a new `ddMMyyyy_HHmm_`. Do **not** write bare `{stem}.md` without `.implement`.
- **`ddMMyyyy` folder** = leading date from the stem (see **Reports date folder**). Create `reports/` and `reports/<ddMMyyyy>/` if missing.
- Never write `*.inventory.md` / `*.inventory.applied.md` / `*.deduped.inventory.applied.md` as implementer outputs.
- Example input `09102026_153513_ai_normalization_project-not_normalized-view-all-users.inventory.json` → stem `09102026_153513_ai_normalization_project-not_normalized-view-all-users` →  
  `…/reports/09102026/09102026_153513_ai_normalization_project-not_normalized-view-all-users.implement.md` + same stem `.implement.applied.md`.
- Re-run on the same source overwrites the same `{stem}.implement.md` / `{stem}.implement.applied.md`.
- Do **not** write at flat `reports/` root or under `.ai/normalized/`.

## Approve

**Approve** = implement all items that remain checked and are not Blocked.
User may uncheck rows or comment overrides (path/signature) before approve.

## Prefer base-class APIs

If a planned method/field is general to a family of types, implement it on the
**base** (`BaseControl`, `BaseModule`, `BaseDialog`, `BaseTable`, …), not on each
subclass. Example: `click()` belongs on `BaseControl`, not only on `Button`.
Table helpers shared by Users / Projects / Templates / User projects belong on
`BaseTable`. See [codegen-rules.md](codegen-rules.md) **Prefer base-class APIs**
and **Table modules**.

## Idempotent API creates

`addUser` / `addProject` / other create `apiMethod`s must **not** always `POST`.
Lookup by stable key first (OpenAPI `…/exists` when available, else list/filter);
**exists → PATCH/PUT** (or reuse id), **missing → POST**. See [codegen-rules.md](codegen-rules.md)
**Idempotent `add*` / create methods** and **Upsert audit**. Reason: many entities
cannot be deleted; re-POST with the same email/name fails on reuse.

## Archive / restore

Never invent `/unarchive` (or similar) from naming convention alone. Resolve via
OpenAPI / openapi-notes / live network capture, or **Blocked** + ask the user.
If live evidence shows `POST …/archive` **toggles** ARCHIVED→ACTIVE, document that
in the approval MD before coding `unarchiveProject`. See codegen-rules
**Archive / restore**.

## Locator and API hard rules

See [codegen-rules.md](codegen-rules.md) **Live-evidence gate**, **Targeted live
open**, **Lessons learned** — no CSS comma in `locatorSpec`, relative
`filter({ has })`, `searchColumn` waits for list reload, `UserApi.addUser`
defaults `type: INTERNAL`.

## Do not

- Write application TS or yml during Analyze
- Use existing project-root `*.yml` / `.playwright-mcp/*.yml` as locator references
- Leave run-scoped `*.implement.snapshots/` after a successful Apply (must delete)
- Write bare `{stem}.md` without the `.implement` skill postfix
- Implement Ready / Out of scope items
- Edit ui-map.json unless user explicitly asks
- Generate or edit specs under `tests/` (read-only reference only)
- Re-snapshot fully mapped Login / Projects / Users List chrome **solely for documentation**
  (opening those screens to implement a Missing control **is** required — see Targeted live open)
- Guess locators from “typical PrimeNG” without live MCP citation
- Invent API endpoints when OpenAPI / `api/` / openapi-notes do not resolve them
- Mutate TestTrack
- Duplicate the same helper on every subclass when it belongs on a base class
- Skip post-Apply locator smoke when Apply created/changed module roots or key controls

## References

- [report-template.md](report-template.md)
- [codegen-rules.md](codegen-rules.md)
- [post-apply-smoke.md](post-apply-smoke.md)
- [../autotest-gap-analyzer/inventory-schema.json](../autotest-gap-analyzer/inventory-schema.json)
- [../normalize-testtrack-scenario/ui-map.json](../normalize-testtrack-scenario/ui-map.json)
- [../normalize-testtrack-scenario/openapi-notes.md](../normalize-testtrack-scenario/openapi-notes.md)
