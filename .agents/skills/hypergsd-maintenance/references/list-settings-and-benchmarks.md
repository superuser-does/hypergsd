# List Settings and performance checks

## Identify the owner of each value

- `Settings/Lists` includes dashboard settings under `Settings/Lists/Dashboard`, not in a sibling family. Check exact membership, order and the optional Contact and Context views. Do not replace a parent prefix across its subtree.
- `group-enabled` and `sort-enabled` (`yes`/`no`) control capabilities. `group-control` and `sort-control` (`show`/`hide`) control the live UI. Fixed `group-by` is separate. Check `filter-by-parent-status` independently of organisation.
- Definition defaults `hgsd-group-default` and `hgsd-sort-default` and call arguments `group-default` and `sort-default` take eligible organisation **keys**. Prefer `hgsd-organisation-key`; inspect `modules/organisation-options.js` for legacy fallback. The `hgsd-group-default()` function returns member titles, not the similarly named field. `default` sort keeps filter order; `modified-desc` means newest first.
- Saved `hgsd-group` and `hgsd-sort` store **member titles**. Resolve the eligible choice from `$:/config/hypergsd/Lists/views/<host>/<heading>`, then `Lists/defaults/<heading>` under the same root, then the author default. Equal resolved captions share defaults. Keep the full suffix intact. Manual order and temporary fold state use different identities.
- For a GroupBy member check `hgsd-group-label-filter` and `hgsd-group-heading-mode` (`plain` or `link`) in the rendered heading. Do not infer display mode from the label text.

## Verify offered options separately from saved choices

- Run `node tests/run-all.js list-settings`, `node tests/run-all.js organisation-options`, and `node tests/run-all.js dashboard-list`. Use `tests/list-settings-test.js` to mount Settings and the live list from the same fixture. Test empty, populated and context-filtered lists: a declared `hgsd-type` determines eligibility even when no rows survive, and Settings must not evaluate the row filter to infer it.
- Locate Settings selects by their bound `field` and member; read live grouping values from the `hgsd-group-option` widgets' `value` attribute in fakeDOM. Compare offered member titles, not selected values or captions. Check the Settings reset value `""` separately from explicit `none`, which overrides the grouping default. Check sort options by direct children and by `optgroup`, not just flattened values: empty categories disappear, singletons stay, and uncategorised sort choices have no `hgsd-sort-category` field.
- Hide a saved option, assert the displayed fallback and row order, then restore visibility and verify the original selection returns without rewriting the stored choice. Separately exercise all `sort-control`/`group-control` combinations: the corresponding live control disappears, but Settings still offers and applies the choice and instance overrides still win. While grouping is active, hiding Group by must not disable include ungrouped.
- When changing list declarations or caption resolution, compare the exact preference and fold-state titles before and after. Test dashboard mounting, ordinary and template transclusion, and a nested disclosure using the real caller scope, without injecting a dashboard's variables into a direct render.

## Benchmark completion dates on Cleanup

- Separate the Complete panel on an open tiddler from the date suffix on each completed action row. Repeatedly rendering one panel does not measure a populated dashboard. In `tests/panel-completion-test.js`, check missing, populated and cleared `gsd_comp_date` values on the same mounted panel. Keep the space and both parentheses inside the date guard.
- Seed `GSD/Cleanup: completed items` with hundreds of dated actions linked to completed projects. Use dates older than the configured minimum. Check the undated action separately in its own panel: the age filter excludes it from Cleanup.
- Count `.gsd-list-item` rows and parenthesised action dates separately. Projects contribute rows but not action dates, and other fragments also use `gsd-muted`. Compare ordered row text before timing. Report visible rows separately from benchmark repetitions.
- In Chromium, close other story tiddlers, disable animation and alternate warmed variants. Measure opening through layout separately from an unrelated edit. A relative-date filter can run on every refresh even when the date has not changed; compare it with a non-empty field check and `<$view format="relativedate">`.

## Separate choice construction, row sorting and refresh

- Before timing a filter, pass `wiki.filterTiddlers` the rendered widget that owns its variables. Check `getVariable` there and assert known matches and exclusions independently of the baseline. Two variants can agree on an empty result because neither saw the host title or date.

- Use `TZ=UTC node tests/dashboard-seeded-bench.js` for a populated baseline. Both completed lists are open and the timed Next → Waiting edit must actually move a row. Warm both variants, alternate repeated A/B and B/A runs, and report construction and edit-to-refresh separately. Keep checks outside timed sections; report variability, and treat differences within repeat-run variation as inconclusive. Label fakeDOM timings separately from browser layout timings.
- To isolate sorting, hold the dropdown and selected SortBy member fixed. In a disposable fixture, vary only that member's `hgsd-sort-filter` using a scoped lookup that returns a tiddler copy; do not write a plugin override. Inspect each rendered `hgsd-ordered-list` filter and verify ordered titles before and after the same edit. Use equivalent output order when testing whether an explicit sort is redundant.
- To diagnose Settings scaling, install counters before filter compilation. Vary row count and registered option count independently; count type-tag lookups and calls or candidates entering `hgsd-organisation-options`. Distinguish parsing from executing a row filter. A microbenchmark of one filter is not evidence of a dashboard speedup.
