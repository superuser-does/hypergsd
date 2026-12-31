---
name: tiddlywiki-mechanics
description: Use when debugging TiddlyWiki filters, widgets or actions.
---
# TiddlyWiki mechanics

Check the installed core (`node -p 'require("tiddlywiki/package.json").version'`). The examples below use 5.4.1. When a rule is in dispute, reduce it to one filter or widget, then test it in its real caller’s scope. A parser error, empty source and out-of-scope variable can all look like a missing control.

- [Widget and parser details](references/widgets.md): punctuation, tag and list actions, checkboxes, selectors, navigation, modals, tag pills, focus and fakeDOM.
- [Stylesheets and print layout](references/stylesheets.md): rendered CSS, wrappers, cascade, sizing and print.
- [Plugins and core versions](references/plugins-and-core.md): optional plugins, language imports, edition downloads, dates, startup, caches and changes by version.
- [Local verification](../tiddlywiki-develop-with-playwright/SKILL.md): the repo harness, browser checks and fixture isolation.

## Tiddler identity and persistence

A plugin supplies a **shadow**. A real tiddler at the same title **overrides** it. `getTiddler(title)` alone cannot distinguish them. Check both `wiki.tiddlerExists(title)` and `wiki.isShadowTiddler(title)`; both are true for an override. Inspect the `title:` header rather than guessing an override’s filename. Never remove a user override without permission.

| Question | Filter on a candidate title |
| --- | --- |
| Is there a real stored tiddler, including an override? | `is[tiddler]` |
| Does a plugin supply a shadow, even if overridden? | `is[shadow]` |
| Is either version available? | `has[title]` |
| Is a field present even if blank? | `has:field[name]` |
| Is a field non-empty? | `has[name]` |

Use `all[shadows+tiddlers]` when enumerating registrations that include shipped members. Test a shadow, an override, a real-only record and an absent title separately. An effective shadow is not evidence of a saved preference. To copy settings, select real sources and exclude real destinations before writing. Guard against open drafts. Use `$timestamp="no"` on individual actions when preserving timestamps; do not change the global setting.

- **Trim typed titles in the creation action.** The navigator trims `draft.title` before validation and collision checking, but `$action-createtiddler` passes `$basetitle` unchanged to `generateNewTitle()` and treats an empty base as a request for the default title. Use `trim[]` and reject a blank result before invoking the action. Keep picker lookups exact, and link or navigate with the actual `createTiddler-title` after numbering.

- **Read saved tiddlers without booting the target wiki.** Boot TiddlyWiki against a disposable fixture to register the deserialisers, then use `$tw.loadTiddlersFromPath()` on the target tiddler directory. Parse title lists with `$tw.utils.parseStringArray()` and distinguish absent fields from empty ones. For `.tid` wiki-test fixtures, parse the embedded sections separately using `tests/wiki-tests.js` as the reference; the filesystem loader reads only the outer tiddler.
- **Check persistence in the target edition.** The default Node sync filter excludes `$:/state/`, whereas single-file export contents depend on the save template. `$:/config/SaverFilter` decides which changes mark the wiki dirty, not what the template serialises. Verify the exact `title:` on disk or the record in the exported JSON store; a title in `$:/StoryList` is only a reference. Test refresh admission separately from persistence.

- Use `$:/config/*` for user preferences that should survive sessions. Do not rely on `$:/state/*` or `$:/temp/*` for durable preferences: a value that appears correct in the current session can fall back to its default on reload.

## Filter runs and operands

- `[tag[A]tag[B]]` intersects; `[tag[A]] [tag[B]]` unions. Use `+[tag[B]]` to restrict existing results. Plain runs can move repeated titles to the end; `:all` appends without deduplicating. Follow it with `+[unique[]]` when you need to keep the first occurrence only.
- Put the entire chain in one run: `[[base]addsuffix<suffix>]`. A later `[[Beta]addsuffix[-test]]` is a valid independent run. `+` (`:and`) replaces the accumulator with the next run’s results. An input-ignoring source can still produce output when the accumulator is empty. Use `~` for a fallback run only when the accumulated result is empty.
- `then` and `else` take **values**, not subfilters. `then[two words]` is a single literal; `then[<name>]` is the literal `<name>`; `then<name>` looks up the variable. `else[x]` supplies `x` only when no results arrive. `then[]` after a successful test produces one empty string, so a following `else` does not fire. Test whether a condition yields results, not whether a returned string reads “false”.
- `get[f]` emits nothing for either a missing field or `f: ""`. In both cases `get[f]match[]` sees no input, while `get[f]else[x]` yields `x`. Test presence **before** projecting the field. `!field:f[yes]` can keep a title missing `f`; `get[f]!match[yes]` drops it. Do not replace one with the other without checking the missing case.
- Remove a default only if it cannot change the following test. `get[f]else[no]match[yes]` needs no fallback, but `get[f]else[no]match[no]` does. Distinguish an empty pipeline from an empty variable before number or date arithmetic. Check a stored date is valid and exactly 17 digits; a minimum length alone admits longer values.
- `match` is exact, including trailing newlines. Use `match[value]` for one test. Adjacent operands are not alternatives. Use separate runs or test membership of a list. In a regexp, check the string reaching the parser after each quoting layer. A filter error can itself become truthy output; inspect the returned array.
- `tag[X]` filters candidates by membership. `tagging[]` takes the **tag title as input**: `[[$:/tags/X]tagging[]]`. Check explicit `list` order, pins and equal sort keys before assuming an alphabetical input. `sort[title]` is redundant only if the actual source and preceding operators already supply that order.

## Scope and lists

- A `$list` filter can read the outer `currentTiddler`. Its body normally rebinds that name; use `variable="member"` to keep the outer title. `:filter` and `:map` also bind each candidate as `currentTiddler`. In `:filter[match<currentTiddler>]` each candidate matches itself. Capture the outer value under another name or use `..currentTiddler` where provided. Keep the run compact: `:filter[<currentTiddler>match<target>]`.
- Feed `wiki.filterTiddlers` the widget owning the variables. Its third argument is a **source iterator**, not a variables object. `subfilter<name>` inherits its input. To sort that input use a complete filter string such as `[sort[]]`, not a leading `+` that expects an accumulator. Check zero, one and several inputs, including duplicates.
- Prefer `=>name` to `:let` for filter assignments. It stores the accumulated results and clears them for the next run. `[[New York]] Paris =>cities [(cities)]` returns both titles; `[<cities>]` reads only `New York`. A filtered `$let` can also hold multiple values.
- Keep lists multi-valued inside filters. Use `format:titlelist[]join[ ]` only when a caller requires a string, and `enlist<names>` to parse that string. Check shared procedures in both directions: a local override can pair an older caller with a newer helper or vice versa. Test the actual titles, not just whether the filter parses.
- Preserve a single title with spaces as one value. `enlist[New Person]` splits it. `get[list]` and `get[tags]` serialise native list fields with `[[…]]` around multi-word titles; `enlist-input[]` can recover the items. Arbitrary array-valued fields need not use that encoding. Use `$tw.utils.stringifyList` for custom title list fields. Check empty selections and multi-word entries round-trip.
- Plain runs can move duplicates; `get[field]` and `:map:flat` can produce repeats. Inspect results before removing `unique[]`. Keep ordering, multiplicity and membership as separate assertions.

## Actions and render time

Rendering action widgets does not invoke them. A button can invoke a procedure containing `<%if%>` and `<$list>`; both work in an action string. Use `tests/upgrade-from-0.15.0-test.js` for a runnable example. Invoke from the actual triggering widget (`button.invokeActionString(button.actions, button, event)`), not the root. Use a real confirmation event or supply the expected confirmation callback in the fixture. Test both cancellation and acceptance.

- `invokeActionString` parses in the invoking scope. A procedure used directly as an attribute supplies its body, not the result of rendering it. For a parameterised call, keep the invocation as quoted wikitext for the action parser or wrap it in a parameterless procedure. A variable attribute such as `test=<<value>>` works when `value` is in scope.
- `Widget.invokeActions` refreshes action children before invoking them. By default, surrounding non-action widgets such as `$let` and `$list` can still hold the earlier render snapshot. Do not expect a later list to see a previous sibling’s write automatically. Check `tv-action-refresh-policy` and any explicit refresh. Read mutable values at invocation when needed. Test a value changed between preview and click.
- For a template copy at an exact title use `$action-createtiddler` with `$template`, `$basetitle` and `$overwrite="yes"` after checking the destination. Without overwrite, a suffix may be generated. Nest actions using `createTiddler-title` inside the creator. Verify the exact record, metadata, source retention and a no-op rerun.

## Markup and transclusion

Blank lines can change whether an HTML element or widget body is parsed as a block. For a compact dynamic description list keep the `<dt>` link and `<dd>` transclusion inline in one list loop without blank lines. Inspect direct children and unwanted `<p>` wrappers, not just text. Use `;` for terms and `:` for definitions in static wikitext.

A filtered attribute ends with `}}}` and the enclosing tag needs its own `>` or `/>`. A quoted filter ending in `unique[]]` is valid. Check the complete surrounding tag, including adjacent closers and macro calls, before blaming the last operator. Inspect literal markup outside intentional code examples. In JavaScript probes use `String.raw` or escape pragma backslashes: a lost `\procedure` can leave a visible button with no working action.

## Procedures and widgets

- **Definition scope:** `$:/tags/Global` reaches page chrome and modals; `$:/tags/Global/View` is imported by ViewTemplate and edit preview. Use the narrowest scope covering every consumer. The bare headless root does not supply the story imports.
- **Separate windows (core 5.4.1):** `$:/core/templates/single.tiddler.window` directly renders `ViewTemplate/body`. It gets `Global/View/Body`, but skips both `Global/View` and sibling `$:/tags/ViewTemplate` components. Supplying definitions alone cannot mount missing panels. For HyperGSD use `tests/single-window-test.js`: render the shipped window template with `currentTiddler` and `tv-window-id` but without the harness's story imports, preserve explicit caller templates, and refresh using the changed child's title. In Playwright, start waiting for the popup before clicking **More → Open in new window**, and close it between trials because core can refocus the same window ID.
- **`<%if%>` conditionals in preference to `<$list>` guards** when a filter is used only for its truthiness — `<$list>` rebinds `currentTiddler` to its loop variable, which shadows ambient scope inside the body. The shortcut is safe by construction: conditional.js compiles it to `$list variable="condition" limit="1"`, so the body renders at most once with the ambient `currentTiddler` intact.
- **ViewTemplate fragments render for the story tiddler only — transcluded content never sees them:** `$transclude` sets `thisTiddler`, NOT `currentTiddler` (transclude.js), so tab panels and any transcluded body render with the AMBIENT `currentTiddler` and no view-template pass (the tabs macro docs' own caveat). Per-tab chrome belongs in the `<<tabs>>` `template` parameter using the documented pattern `<$tiddler tiddler=<<currentTab>>><$transclude $mode="block"/></$tiddler>` — under the wrapper, gates and `<$view>` see the tab tiddler, and the template can transclude the ViewTemplate fragment itself so the markup lives in one place (the release-date line on Version history is the worked example).
- **A tiddler tagged into a per-tiddler template must scope its gate to `all[current]`:** a wiki-wide condition like `[tag[X]has[f]]` there asks whether ANY tiddler matches — true on every tiddler once one does — so the body renders everywhere while `<$view field=f>` reads the viewed tiddler's missing field: a bare label with no value on every tiddler, the intended line nowhere (the release-date fragment shipped exactly this; the shape is `[all[current]tag[X]has[f]]`).

## Performance

- Both `:filter` and `:map` create a scoped widget per candidate. Prefer a direct predicate such as `!gsd_complete[true]` when absent and blank fields should pass. For fixed membership, `:intersection` evaluates the right side once for a non-empty left side and preserves left-side order. In 5.4.1 it still uses `indexOf`, not a set. Do not hoist a right side that depends on the candidate.
- Use `:map:flat` to collect all results without first running the same subfilter as a predicate. Check dependencies on `index`, `revIndex` and `length` before changing the input. In 5.4.1 `A B :map:flat[match[A]]` returns `A` and an empty string. Append `+[!match[]unique[]]` only for consumers that want distinct, non-blank values in first occurrence order.
- A top-level `tag[X]` normally starts with real tiddlers. Adding `all[tiddlers]` there is not an index optimisation. Inside a subfilter with a restricted source it can be essential. Check the incoming iterator before dropping it: `is[tiddler]` includes real system tiddlers, whereas `!is[system]` excludes them.
- **Filter order:** `has[field]` can be logically redundant but much cheaper than running `:filter[get[field]…]` on every title. Narrow the input first. A field lookup can also use an index: for project completion warnings, project-first beat tag-first. Benchmark sparse and dense data, including absent fields and explicit zeroes. Compare ordered titles, not just counts, then rotate warmed variants and compare median times.

- Hoist repeated lookups only when their inputs are shared across the loop. Recheck after edits: caching a value in a parent can make it stale or rebuild a subtree on every keystroke. Stable filter text can still use variable operands; distinguish parse cost from evaluation cost.
- Confirm any reported difference with repeated, interleaved runs of the relevant benchmark. See [List Settings and performance checks](../hypergsd-maintenance/references/list-settings-and-benchmarks.md).