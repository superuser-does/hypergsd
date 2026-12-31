# HyperGSD interaction checks

Use [CODEMAP.md](../../../../CODEMAP.md) to locate the implementation and [HyperGSD API](../../../../editions/site/tiddlers/HyperGSD%20API.tid) for its documented contract. The checks below cover behaviour that is easy to miss when testing one component in isolation.

## Cleanup archive buttons

- Add optional archive operations as members of `$:/tags/hypergsd/Cleanup/ArchiveButtons` in the plugin that owns the item type. Pass the unevaluated eligibility filter to `hgsd-cleanup-archive-button` so the render gate and click-time batch use the same rule. Test against the core-only fixture to catch accidental dependencies on an optional member.
- Keep the parent's eligibility independent of the reference's archive state: an archived parent can still qualify, an archived reference cannot. Exercise the confirmation and rename in a disposable browser wiki as well as the headless fixture; core only registers the rename message handler in the browser.

## Realms and contexts

- Read [realm scoping](../../../../editions/site/tiddlers/Boilerplate%3A%20realm%20scoping.tid) and exercise the [realm selection matrix](filter-audits.md#exercise-the-surfaces). In append pickers test both directions: omitting `realm-scope` uses the selection; an explicitly blank scope includes every realm.
- For [inheritance](../../../../editions/site/tiddlers/Inheritance%20%28API%29.tid), give the caller multiple realms and contexts. Check the union with creation defaults and modal picks. Keep selection filters separate from creation defaults. Test a blank caller, explicit caller and ambient caller. Do not inherit `GSD/Contexts` as an informal tag; that would register the new item as a context.
- Render the same row in two groups and two list instances. Open one contextualise picker, change a tag and check every copy. Scope the state by row, group and instance; `qualify` alone can be identical across rows. Test the creation of a new grouped copy as well as removal of an old one.

## Creation and pickers

Check [the input](../../../../editions/site/tiddlers/hgsd.pick%20widget.tid), [field](../../../../editions/site/tiddlers/hgsd.pick-field%20widget.tid), [append](../../../../editions/site/tiddlers/hgsd.pick-append%20widget.tid) and [tag](../../../../editions/site/tiddlers/hgsd.pick-tags%20widget.tid) contracts against real callers. Follow [the local checks](../../tiddlywiki-develop-with-playwright/SKILL.md#picker-checks) for tests and browser setup.

- Keep search, preview, popup and pointer preferences in the input. Without child actions it only fills the draft. Enter runs the children; a result click fills first and runs them only if instant commit is enabled (fine on, coarse off by default). Test both overrides. Keep explicit Add/Save independent of pointer class.
- On an API change compare every call with the declaration, including defaults, child content, private procedures, examples, lingo and refresh gates. Trace ambient variables through transclusions before removing a parameter. Prefer a shared private row to a new public wrapper: append and tags share `hgsd-append-row`, not a public widget hierarchy.
- Check the host, caller and target separately. Repeat Add, Enter, click and create with a target different from the host. For `own` inspect the target list; for `item` inspect the picked or created tiddler. Switch Action → Project → Action to check independent status choices. Cancel a linked creation, then start an unrelated one to catch stale link stamps.
- Only empty Enter while changing a set field clears it. Keep the clear hint out of empty initial fields. Blank appends must not change timestamps. Reject unrelated existing titles in typed filters and context editors, not just in suggestions. Do not impose tag validation on free-text relationships.
- Keep identity, creation and editor visibility independent. Cross `tag-prefix` with `new-type`: look up the full tag title, store the short name, test an unrelated short-title collision and never create a tiddler just because a name is new. Exercise missing, existing, draft, duplicate, multi-word and whitespace-only input. The list row, modal and Capture must agree on context validity even when their close behaviour differs.
- Remove one of two Capture defaults in the modal and submit twice. The next item gets both defaults again; removing one in Capture changes subsequent items. A present blank override suppresses defaults, not caller inheritance. Check legacy single `text` alongside `list`, a caller sharing a removed tag, and core without Contexts. Allow tag popups through every enclosing refresh gate.

## Layout and tag pills

Check flex gaps after `\whitespace trim`, and distinguish a fit-content panel from a full-width modal. Test narrow and wide containers with the sidebar open and closed. Use `tests/list-row-layout-browser.js` and `tests/manual-list-order-browser.js` separately from the Node suite.

**List titles:** keep `.gsd-list-item-title` a direct child of `.gsd-list-item`. Both the shrink rules in `ui/stylesheet/lists.tid` and the `:scope >` lookups in `ListOrderDrag.prototype.drop` depend on it. A new `div` or `span` wrapper refuses to shrink and can widen the entire column. Target rows with a direct title, not every `.gsd-list-item` (also used for pickers and panels).

**Narrow rows:** give even short titles a line of their own between prefix and suffix controls. Let long titles wrap within that space. Keep wide rows compact. Judge by available row width, not device type: opening the sidebar or adding a dashboard portion can make a desktop row narrower than a phone row. A preferred `ch` basis alone cannot guarantee a separate line, especially with a `max-content` cap. Preserve predictable control positions rather than making a special case for a lone contextualise button.

**Context tags:** let `.hgsd-contextualise` wrap between whole pills and constrain the group to the row. Vanilla's `white-space: break-spaces` already wraps multi-word labels. Test an unbroken identifier separately: a flex item's automatic minimum can prevent it shrinking even with inherited `overflow-wrap: break-word`. Keep any sizing fix local to the context group, not the theme's tag rules.

**Pick-field reveal hook:** `hgsd-pick-field-reveal` belongs on the two styled `$reveal` wrappers in the set state, not on every reveal. In `ui/stylesheet/lists.tid`, `:has(> a)` selects the value wrapper for title wrapping, and `:has(> .hgsd-panel-items:empty)` collapses the panel-items wrapper so it leaves no extra flex gap. Style the plugin-owned hook, not core's `.tc-reveal`, which is deprecated for styling.

Check the realm modal, context add-row and existing context pills separately. Compare framed and unframed inputs, contrast on coloured tags, keyboard focus, navigation and inherited theme styles. Keep pill input styling local to `.tc-tag-label .hgsd-tag-pill-input`.

- **Modal title:** in `ui/new-gsd-modal.tid`, `hgsd-tag-pill: yes` on a registered type enables the tag-pill treatment. Look up the type using `all[shadows+tiddlers]` and `$:/tags/hypergsd/Types`. Check a context, an unflagged type and the absence of the contexts plugin.

## Ticklers

Read [Ticklers](../../../../editions/site/tiddlers/Ticklers.tid) and trace the check in `hypergsd-ticklers/modules/tickler-check.tid`. Test scheduling separately from eligibility and rollover.

- **Rollover:** advance from the stored UTC date by whole intervals to the first occurrence strictly after UTC today. Never enumerate missed dates. Check both fields with `has[]` before per-item filters, then check the date and positive interval. Do not apply the repeat requirement to incomplete actions in the alert pass: one-shots must still alert.
- **Date integrity:** reject an empty parsed timestamp before arithmetic and require exactly 17 digits before writing either date or history. Test a malformed date that sorts before today, an exact interval boundary, a long absence and an extreme interval.

- **Eligibility:** due or overdue on the local calendar (strip the nine trailing zeroes from the stored UTC date and compare `lteq` the local 8-digit day). Completed ticklers qualify only with a positive `gsd_tickler_repeat_days`; missing, empty, zero and non-numeric intervals are one-shot. The alert `component` holds the localised due/overdue title and `modified` holds the stored date.
- **Raising and rollover:** render then invoke so the banner shows the old date. Preserve completion. `$:/temp/hypergsd/ticklers/alert-day` gates raising, not rollover. Dismissal lasts for that occurrence; overdue one-shots alert again on a new day or session. A reminder date assigned after the day's pass waits for the next day or reload.
- **Benchmarking:** follow `runCheck()` in `tests/tickler-test.js`. For rollover alone, set the alert marker to the local day and restore the same due dates and history before each timed run. Otherwise later runs measure already-advanced items. Verify dates, history and completion outside the timer. Report selection-filter timings separately from full checks.
- **Placement:** `GSD/Ticklers` lists requiring action (incomplete and due), Upcoming (future, regardless of completion), and Old ticklers (completed and past, lazily collapsed). Rolling a repeating tickler can move it to Upcoming before the banner is handled. The requiring-action member joins both dashboards' Portion/Top bands. Empty `list-before` pins it first even after a portion change; a Settings drag clears the pin.
- **Shift visibility:** Settings uses separate `$:/config/hypergsd/Ticklers/Shifts/{Panel,Alert}/visibility/` prefixes. Day/week appear on both; month/year are panel-only, with year hidden by default. Verify both surfaces with `node tests/tickler-shift-settings-test.js`.
- **Shift semantics:** `Ticklers/Shifts/Panel` shifts the stored date. `Ticklers/Shifts/Alert` counts from today and dismisses the alert. Check `hgsd-shift-days`, `caption` and `tooltip` independently; shared membership does not mean a shared base date.

## Print and priority colours

- Read [Stylesheets and print layout](../../tiddlywiki-mechanics/references/stylesheets.md#print-layout). Test `tests/print-hooks-test.js` for hooks and browser print media for the cascade. Hide controls, not their stored values. Keep the append-row print hook on the wrapper without a competing display rule.
- Toggle blank-field visibility. A populated relationship has a link, whereas a populated reminder date has a Clear button. Verify both selectors. Check selected grouping and active filters without printing the full set of controls.
- Check the priority palette dictionary, generated styles, selected radio and dropdown together. Verify text and icons with and without background fills, and the separate outline colour on paper.
