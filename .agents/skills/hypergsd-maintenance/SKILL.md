---
name: hypergsd-maintenance
description: Use when naming, changing or testing HyperGSD features.
---

# HyperGSD maintenance

## Where to look first

- Use [CODEMAP.md](../../../CODEMAP.md) to find the owning plugin, callers and dependencies. Search for the feature or identifier rather than reading the whole map. Start with sections 2–3 for code organisation and coupling, 4 for the data model, 5–5b for the API, configuration and ambient variables, and 6 for behaviour.
- Read the relevant [HyperGSD documentation](../../../editions/site/tiddlers/) and [HyperGSD API](../../../editions/site/tiddlers/HyperGSD%20API.tid) page for the intended behaviour and supported extension points. Follow links as well as tag membership. An exported helper is not necessarily public API.
- Verify the contract in `plugins/` and `tests/`. Trace the declaration through a real caller to the rendered output and writes. If documentation and code disagree, establish the intended behaviour before changing either. Keep the map and affected documentation current under the [editing rules](../my-tiddlywiki-preferences/SKILL.md#workflow). Keep implementation inventories there, not in this skill.

## Choose names from the Vocabulary

**Before naming a variable, parameter, field, procedure, function, widget, tag, setting or Lingo key, consult [Vocabulary](../../../editions/site/tiddlers/Vocabulary.tid).** The index is generated: read the [individual definitions](../../../editions/site/tiddlers/vocabulary/) and follow related terms. Pick the term for what the value represents or what the operation does, then check how neighbouring code spells it.

- Distinguish the **host** displaying a list, the **caller** starting an operation and the **target** it changes. They may happen to be the same tiddler. Name the role, not that coincidence.
- Distinguish an **option key** from a **member title**, and a **list heading** from a **group heading**. For example, `hgsd-host-list-heading` identifies the displayed heading used to match a control, not a host title or a group label.
- Use the same domain term across layers, with the syntax appropriate to each. Check [Fields and State](../../../editions/site/tiddlers/Fields%20and%20State.tid), [Procedures and Globals](../../../editions/site/tiddlers/Procedures%20and%20Globals.tid), [Widgets](../../../editions/site/tiddlers/Widgets.tid) and [Localisation](../../../editions/site/tiddlers/Localisation.tid). Preserve established `gsd_` item fields, `hgsd-` extension fields and core names such as `caption`. Use a verb for an operation and spell out its object.
- If the concept is genuinely new, explain how it differs from the nearest term and add a short linked definition when it belongs in the data model. Do not create a synonym for an existing concept, document every local identifier or redefine TiddlyWiki primitives. A naming choice for new code is not permission to rename a public API or migrate user data.

## Read the relevant checks

- For a rename, field audit, release note, glossary entry or migration, read [Names, documentation and upgrades](references/naming-and-upgrades.md).
- Before removing filter steps, read [Auditing HyperGSD filters](references/filter-audits.md) for ordered equivalence, realm selections, blank writes and refresh checks.
- For grouping, sorting, Settings, saved choices or timing, read [List Settings and performance checks](references/list-settings-and-benchmarks.md).
- For cleanup, realms, contexts, status, pickers, tag pills, ticklers, printing or priority colours, read [Interactions and optional features](references/interactions.md).

## Checks that cross feature boundaries

- **Registration:** discover members from the registration tag, including shadows and real overrides. Do not infer type from a title prefix: `GSD/Contexts` is a counterexample. Test with the owning plugin present and absent. See [Type tag list](../../../editions/site/tiddlers/Type%20tag%20list.tid).
- **Layout:** membership comes before placement. A `Portion` tag alone cannot add a list to a dashboard. Test independent placement, visibility and pins on each host. Keep `Top` and `Bottom` out of numeric column sorting. Distinguish [dashboard lists](../../../editions/site/tiddlers/Dashboard%20tag%20lists.tid), [ViewPlacement](../../../editions/site/tiddlers/ViewPlacement.tid) and [Fragments](../../../editions/site/tiddlers/Fragments.tid). A panel fragment can depend on the linked target’s type, not the host’s.
- **Creation:** test direct creation, confirmed modal submission and cancellation separately. Distinguish `gsd-status` on the new item from `gsd-status-update` on the caller. Keep caller-derived values in scope. Pass parameterised quick-add procedures as quoted wikitext, e.g. `add-button="<<hgsd-new-button-action waiting>>"`. See [the new-button widget](../../../editions/site/tiddlers/hgsd.new-button%20widget.tid).
- **Refresh:** read [Refresh gates](../../../editions/site/tiddlers/Refresh%20gates.tid) and [the refresh widget](../../../editions/site/tiddlers/refresh%20widget.tid). Trace writes through every ancestor. Test creation, deletion and an unrelated edit on a mounted tree. Inspect children, not the return value: a blocked gate can return `true`. Declare a feature’s state prefixes on its member, not in another plugin’s gate (`tests/gate-purity-test.js`). Check repeated and grouped copies independently.
- **Lists:** start with [the list widget](../../../editions/site/tiddlers/hgsd.list%20widget.tid). Change a translated heading and verify that live controls, shared defaults and scoped refresh still agree. Test manual order separately: preserve the native `list`, host and member identity, incremental row refresh and native link drag payload. Check the first move, reset and an unrelated list.

## Verify the change

- Use `tests/lib/harness.js` and `node tests/run-all.js <substring>` for focused checks, then `npm test`. The family fixture links to the checkout and needs its external trashbin dependency. `tests/fixture-absent` exercises the main plugin alone. For wiki-test cases inspect `node tests/wiki-tests.js --show <case>` or `--show-after` before recording expectations.
- Check the actual destination with `widget.getAttribute("tiddler")` or `getAttribute("set")`, then inspect the record. Use array-aware assertions and explicit fixture fields: `gsd_complete[false]` does not match a missing field. A failure may be a regression or a stale fixture. Verify the contract before changing an expectation.
- Follow [local browser verification](../tiddlywiki-develop-with-playwright/SKILL.md) for interaction, layout and persistence. The Node suite does not run browser scripts. Build with `npm run build:site:dev`; both site servers can save into `editions/site/tiddlers/`. Test writes in a disposable copy, not the source wiki. Check for incidental `$:/StoryList` changes.
- For packaging changes, inspect both `download-*` templates and boot both actual downloads. A site tiddler is not automatically included; a listed plugin brings its members. Check the plugin library through its iframe protocol, not just the landing page. Use [the project scripts](../../../package.json) for current build targets.
- `npm run bench` rewrites `tests/portion-bench-results.json`. Use a disposable checkout for the full benchmark run. Separate measured performance improvements from readability changes.