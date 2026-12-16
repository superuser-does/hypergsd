# Make dashboard Settings offer the same choices as each list

Status: proposed follow-up to `87187a1`. No Settings eligibility changes have been made yet. Start by reading `AGENTS.md` and the project skills, checking the current branch and reviewing the declaration inventory below. Confirm the author-facing contract before implementing it.

## Outcome

A user configuring References should not be offered an action-only sort or grouping that the list will ignore. If an author hides Priority with `-[priority]`, it should disappear from both pickers on that Settings row and both controls on the list. The author should not have to repeat a heading, filter, type or restriction for Settings.

This is about which defaults a user can choose. Do not change list membership, item fields, existing preference keys or the global option visibility editor. An instance can still have a saved choice different from its configured default.

## Current implementation

- `plugins/hypergsd/modules/widgets/hgsd-list.tid`: `hgsd-offered-members(family)` derives candidates in tag order, checks global visibility and `hgsd-types`, then applies `organisation-options`. Effective choices use the resulting titles. The deprecated `group-members` override intentionally bypasses all three checks for grouping.
- `plugins/hypergsd/modules/list-filter-types.js` infers types from row-producing filter runs without executing the list. The widget falls back to row tags if inference fails. A type mentioned only in a subtraction or predicate is not another row type.
- `plugins/hypergsd/modules/organisation-options.js` resolves shared and legacy keys. `plugins/hypergsd/ui/components/view-label.tid` already supplies labels to both surfaces. Reuse both. `modified-desc` is the key for Recently modified.
- `plugins/hypergsd/ui/components/list-item-template.tid` reads `hgsd-heading`, resolves the heading and writes defaults to `$:/config/hypergsd/list-default/<heading>`. Its two independent tag filters only apply global visibility. Settings does not run the list body or inherit the widget's local variables.
- `tests/dashboard-list-test.js` around lines 1290–1340 currently expects three selects per dashboard row and all sort members. Replace those assumptions with per-row assertions, not weaker counts.

## Proposed design — validate before migration

Keep a dashboard list's stable declarations on its member tiddler. Use one resolver in both contexts. Prefer a shared filter with inferred types over mandatory type metadata. The field names below, other than `hgsd-heading`, are proposals for list members, not a shipped API.

| Information | Proposed source | Rule |
| --- | --- | --- |
| Heading | Existing `hgsd-heading` | Resolve a language title or literal once using the same fallback on both surfaces. |
| Row type evidence | `hgsd-list-filter` | Store a static filter or a reusable base filter. Infer from its syntax; never enumerate matching rows in Settings. |
| Exceptional types | Optional `hgsd-types` on the list member | Use only when the filter cannot express a stable row type. Distinguish this from the same field on option members, which describes applicability. |
| Restrictions | Optional `hgsd-organisation-options` | Same key syntax as the widget. Leave absent for unrestricted lists. |
| Enabled controls | Shared declaration for group/sort enablement | Inventory existing combinations before choosing a representation. Do not infer “disabled” merely because a legacy member lacks new metadata. |

Do not move every widget parameter into a field. Leave runtime row predicates, buttons, scopes and instance-specific behaviour in the list body. Move defaults only if needed to remove actual duplication. Keep standalone `$hgsd.list` calls working without a dashboard member.

## Implementation sequence

1. **Inventory the callers.** Search `plugins/` for `hgsd-heading:`, `<$hgsd.list`, `list-filter=`, `group-select=`, `sort-select=` and `organisation-options=`. Record static, dynamic, multiple-widget, standalone and shared-heading cases. Trace how the dashboard chassis transcludes a member. Do not assume `currentTiddler` is the member: it may be the host. Capture the member title before nested transclusions, and test that view-state and fold-state titles are unchanged.
2. **Write failing parity tests.** Render the Settings row and actual list from the same fixture. Compare option values by family, not label text. Exclude Settings-only “List default” from the comparison and check the explicit `none` sentinel separately. Demonstrate the References discrepancy and a synthetic list that excludes Priority. Add a legacy member with only a heading as a compatibility control.
3. **Prove two declarations first.** For `plugins/hypergsd/ui/lists/next-action-list.tid`, move the literal filter into one field and consume it at runtime. For `plugins/hypergsd-references/ui/lists/references-list.tid`, share the existing `base-filter` and append the optional project predicate only at runtime. Check the selected project still changes rows but not option eligibility. Neither example should need explicit types. Do not parse arbitrary widget invocation text or execute dashboard bodies in Settings.
4. **Share derivation.** Make the existing offered-member functions available to both contexts in the narrowest common import scope. Bind resolved types and restrictions explicitly; do not rely on other lists' ambient variables. Derive types once per declaration and offered titles once per enabled family. Keep the tag order, legacy field fallbacks, optional categories, singletons and third-party members. Do not duplicate visibility checks or filter each category again.
5. **Wire Settings.** Replace both tag scans with the shared results. Suppress disabled or empty pickers and their labels, not the draggable row, visibility checkbox or Portion picker. Keep the Settings-only reset choice and `none` distinct. When a saved default is unavailable, show the reset/fallback state without writing over the saved value; verify that a subsequent choice writes the original field. Inspect `modules/widgets/organisation-controls.js` before deciding whether core select behaviour needs adapting here.
6. **Migrate the remaining dashboard lists in small batches** after both examples pass. Remove duplicated heading and filter literals where the shared declaration is authoritative. Keep existing widget attributes for standalone use and explicit overrides. Do not introduce plugin-name or type-specific branches.
7. **Update `CODEMAP.md` and author documentation.** Show one static list and one dynamic list. Explain the fallback cases and how to restrict a shared key. Check headers before touching `editions/site/tiddlers/`; skip any file with `creator` or `modifier`. Do not edit READMEs or bump versions.

## Decisions to settle during the inventory

- **Unknown is not empty.** For old members with no usable type evidence, prefer today's globally enabled options over silently hiding all typed choices. For a declared list with known types and zero rows, keep the same choices as when populated. Preserve the widget's row fallback. Document where exact parity is impossible without additional metadata.
- **Shared headings.** Defaults are keyed by resolved heading, not member title. Identify members that share a heading but have different choices. Prefer keeping storage unchanged and filtering each Settings row against its own declaration. Confirm the policy if a choice valid for one sibling is unavailable on another.
- **Runtime overrides.** A per-instance attribute or filter depending on local variables cannot necessarily be reproduced in Settings. Prefer explicit widget values over member fields at runtime. Define how to distinguish omitted values from explicit blank or `no`. Settings should represent stable defaults, not guess a host's runtime state. Keep deprecated `group-members` working; do not add a second override interface.

## Verification and acceptance

- Compare empty and populated Actions, References, mixed Action + Project, a missing optional plugin, a third-party option and a list with one or both controls disabled. Test positive and negative key filters, global hide/show on refresh, no duplicate options and a singleton Priority category.
- Confirm list rows, manual ordering, default filter order, selected projects, unrelated strip members, fold state and heading-based persistence are unchanged. A stale preference must survive hide/show without a write. Changing a Settings default must affect an instance without a saved override, not replace an instance override.
- Run `TZ=UTC node tests/dashboard-list-test.js`, `TZ=UTC node tests/organisation-options-test.js`, `TZ=UTC node tests/sort-by-test.js` and `npm test`. The starting revision passed all 63 test files. Inspect heading-resolution and scoped-refresh coverage as part of the migration.
- Run `npm run build:site:dev`. Open `output/dev/index.html` in fresh Chromium, exercise both Settings and the affected dashboard, and verify real selections, reset, visibility refresh and storage. Use disposable fixtures, not a live wiki.
- Compare repeated `TZ=UTC node tests/dashboard-seeded-bench.js` runs before and after. Separately measure Settings rendering with the same declarations and increasing row counts. Verify Settings never executes row filters or renders list bodies, and relevance checks scale with registered options, not items. Report measurements rather than inferring speed from fewer source lines.

Suggested first checkpoint for the next chat: return the caller inventory, proposed declaration syntax and before/after Next Actions and References examples for approval before migrating the family.