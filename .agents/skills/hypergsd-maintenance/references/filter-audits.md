# Auditing HyperGSD filters

Start with the result the caller needs: ordered titles, projected values, a non-empty result or a write. A shorter filter is not necessarily faster. For an audit, report candidates and counterexamples before editing plugin code.

## Compare like with like

1. Inventory operators in tracked plugin bodies, filter fields and JavaScript-built expressions. Exclude comments and count occurrences separately from lines and files. Trace each expression to its consumer, including any source reset, draft policy, order and final limit.
2. Boot `tests/lib/harness.js` in a disposable fixture under `TZ=UTC`. Check `$tw.version`. Extract the actual expression from the loaded tiddler. Use the widget that owns the imports and variables, and pass `wiki.makeTiddlerIterator(titles)` as the third argument to `wiki.filterTiddlers` when the caller restricts the source. Assert a known hit and miss and reject filter errors before comparing.
3. Run both variants on **one snapshot**. Compare complete arrays in order, including duplicates, without sorting or deduplicating. Use `Array.from` for arrays from another JavaScript realm. Two truthy results can contain different titles. If replacing compiled filters in a probe, intercept before compilation, delegate unrelated calls unchanged and assert that each candidate actually ran.
4. When the user requests a check against saved data, load only the necessary data fields into the disposable fixture after boot. Never boot the live wiki, execute its modules or save a copy of private records. Check for concurrent changes during import. Distinguish shipped definitions from overrides and simulated state from exercised inputs. Report coverage and differences without printing private values. Do not use saved user records as migration fixtures.

## Decide what can be removed

| Candidate | Check before changing it |
| --- | --- |
| `get[f]!match[]` | On 5.4.1 `get` already drops missing and empty strings, but keeps whitespace and `0`. This does not justify removing `!is[blank]` after `trim[]`, or `!match[]` after a variable lookup. |
| `get[f]else[]trim[]minlength[1]` | The final test rejects the fallback. Remove only `else[]`, not trimming or validation. Check priority labels and other fallback runs in their original order. |
| `<value>!match[]then<value>else<fallback>` | A stable scalar that survives the test is already the desired value. Retain the blank check. Do not substitute a field selector for `get` if the caller needs the field value rather than the source title. |
| `:filter[enlist<scope-base>match<currentTiddler>]` | Compare `:intersection[enlist<scope-base>]` with the same left side. This avoids parsing the base for each candidate, not the cost of every membership lookup. Reversing the operands can reorder the list. |
| `:filter[get[gsd_prerequisites]enlist-input[]match<target>]` | Try `contains:gsd_prerequisites<target>` in the candidate run. It tests an exact title-list entry, not a substring or scalar field. Exercise repeated entries, multi-word titles and near matches. Preserve the warning’s `all[tiddlers]` reset and outer limit; check the panel’s `dependant-item` list and sort separately. |
| Cleanup archive exclusion | Apply the independent `!prefix<archived-exclude-prefix>` before per-item parent lookups. Use the caller’s **negative** age offset for `!days:gsd_comp_date<age-in-days>`. Verify old rows survive and exercise both archive and parent switches. Excluding all system titles is not the same as excluding an archive prefix. |
| `limit[1]` inside a predicate | `:filter` tests non-emptiness. A limit there does not limit the outer list or guarantee early termination. Keep an outer limit when the caller needs the first result. |

## Exercise the surfaces

- **Realms:** test both branches in `plugins/hypergsd/modules/realm-scopes.tid`. Cover an absent selection, explicit all, explicit none, unassigned only (`no-realm`), selected realms with and without unassigned items, and mixed selections. Include a dual-tagged row, an unselected third realm and a tagged title outside the base. Even selecting everything can change order. Refresh a mounted list and an open picker through each transition, including deletion of the selection record. Compare each with its own baseline: an unsorted list and an alphabetised picker need not agree on order.
- **Blank writes:** test no input, a missing field, `""`, spaces and a populated value. Invoke keyboard commit and Clear separately. Check field existence, raw and parsed values, affected titles, modification timestamps and change counts. A blank `$action-listops` append can rewrite an unchanged logical list. Do not remove optional-write guards on the strength of a read-only comparison.
- **Refresh:** compare two mounted trees after the same edits and check against a fresh render so two stale trees cannot pass. Move an actually visible row, then edit an unrelated existing tiddler. Check ordered widget results, row titles, retained nodes and recomputations. Inspect a checkbox’s `checked` property separately from serialised HTML. If relative completion dates differ, render the baseline twice and pin the formatter’s clock in both fixtures; do not strip numbers from the comparison.

## Measure the effect

Run `node tests/run-all.js realm`, `node tests/run-all.js pick` and the suites for the affected consumers. These verify shipped code, not an in-memory candidate. For comparisons, restore inputs before each sample, keep instrumentation equal, warm up with five pairs and alternate at least fifteen measured pairs. Vary dataset size and match density. Report median milliseconds and variation for isolated filters, construction, a status change and an unrelated refresh separately. For realm scope, count base-list parses and per-item widgets, not just top-level filter calls. Follow the [dashboard benchmark procedure](list-settings-and-benchmarks.md#separate-choice-construction-row-sorting-and-refresh) before claiming a user-visible benefit.
