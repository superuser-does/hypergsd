# HyperGSD names, documentation and upgrades

## Trace a name before changing it

Start at the consumer, not a spelling match. Read the declaration, its callers, the registration tag and its members, the Settings editor and the renderer. Trace the value that is actually read or written. Search tests, the site’s runnable examples, the language dictionaries and `CODEMAP.md` as well as the plugins. Use [the naming ledger](../../../../migrations/hypergsd-naming.json) for the v0.15.0 comparison, not as a runtime input or permission to move user data.

- A **family** is a registration point, a **member** is a tiddler and a **membership** is the association between them. Count memberships separately from unique titles. A member may appear on several surfaces with different order, visibility and portion. Keep unrelated tags, `list`, `list-before` and `list-after`, including meaningful empty pins.
- A **title** is not a caption. A **Lingo key** resolves relative to a **Lingo base**. Use core-style role names (`Caption`, `Description`, `Hint`) where they fit. Check resolved strings in the full family and in the main plugin alone. Change a translated heading in a fixture to expose controls or preferences still addressed by the old text.
- Compare exact titles, prefixes with a boundary and final segments separately. Do not split the remainder of a preference path on `/`: both a host and a member title can contain slashes. Check for duplicate destinations and overlaps before changing sources. Move plugin files with their title suffixes. Moving a site file without changing its title only affects filesystem consumers.
- Separate item data (`gsd_…`, item tags), extension declarations (`hgsd-…`, registration tags), widget arguments, configuration, manual order and session state. Do not turn an input rename into a blanket field migration. Keep working extension points independent of optional plugins; test presence and absence.

## Vocabulary and API pages

For new identifiers follow [Naming principles](../../../../editions/site/tiddlers/vocabulary/Naming%20principles.tid). This guide lives beside the index and carries `Documentation` and `Development`, not `Vocabulary`. Select definitions by tag, not by directory. For public changes verify the supported names and examples against the API page, not just a private helper with a similar name.

For an API audit, follow links from `HyperGSD API` as well as tag membership. Read headers only before the first blank line: fenced examples have their own headers. Check example tags against the consuming code. Verify defaults and scope against the widget declaration and its tags, then trace the actual writes. Quick creation and modal submission can set different fields even when launched from the same picker.

After `npm run build:site:dev`, compare the actual titles returned by `$tw.wiki.getTiddlersWithTag('HyperGSD API')` in `output/dev/index.html` with that inventory. Render each page with its own `currentTiddler` and the imports from `tests/lib/harness.js`. Check missing links, ignore literal code when scanning for leaked markup, and count table widths with `rowSpan` and `colSpan`. Exercise runnable examples separately with in-memory data.

Use [Vocabulary](../../../../editions/site/tiddlers/vocabulary/Vocabulary.tid) to explain the data model and relationships. Write one short, linked definition per `vocabulary/terms/<term>.tid`, with `title: <term>` and `tags: Vocabulary`. Name the concept, not the implementation. Put literal fields and variables in backticks. Link to TiddlyWiki’s own documentation for procedures, functions, macros and widgets rather than maintaining parallel definitions.

Give the definition the plain title. Where it conflicts with an API page, disambiguate the latter with ` (API)` and retarget incoming links according to intent. `[[Project]]` and `[[Project|Project (API)]]` display alike but lead to different pages. Check the API contents and examples as well as backlinks: a link can resolve to the wrong page. A physical folder or the index’s display fallback is not a namespace.

Keep the introduction and one compact `<dl>`. Search the titles and text of `[tag[Vocabulary]!is[draft]]`. Group each linked `<dt>` and transcluding `<dd>` in one full-column inline-block `<div>` so a column break cannot separate them. Avoid blank lines inside the list.

In a disposable build compare `dl > div > dt` with the live filter result, not a fixed count. Check for non-empty definitions, no paragraph wrappers or missing links, and intact pairs at several widths, including a single search result. Check that Escape restores the full list. Add and remove the tag in memory and check refresh. Follow a term through to its API page.

## Upgrading from v0.15.0

Use the [upgrade guide](../../../../migrations/upgrade-from-0.15.0.md) and [standalone migration tiddler](../../../../editions/site/tiddlers/versions/Migrating%20from%20HyperGSD%200.15.0.tid). Test one direct upgrade from the released version to the current plugins, not a chain of development snapshots. Keep historical release notes historical. Keep the migration pages beside `Version history.tid` in `versions/`, outside the release-note tabs. Only the numbered notes in `versions/releases/` carry the `Version history` tag.

1. Use one draggable wikitext page. Opening or importing it must not write settings. Share selection logic between the optional preview and the confirmed button. Read current state again when applying. Do not require a separate module, a reload after import or a global review.
2. Resolve registrations against `all[shadows+tiddlers]`, but write only real records. `is[tiddler]` distinguishes an override from an unmodified shadow. Check both ends for drafts. Skip a collision, existing field (even blank) or ambiguous value locally; independent changes should still proceed. Do not infer intent from arbitrary tiddler bodies. Local code, widget calls and Drawers are manual checks.
3. For a title copy, exclude real destinations first. Use `$action-createtiddler` with `$template`, `$basetitle`, `$overwrite="yes"` and `$timestamp="no"` to land exactly on a shadow title. Keep the source. Use core field actions on registered members in place, preserving metadata and order. Suppress timestamps per action, never globally.
4. Keep the source-to-destination record at `$:/config/hypergsd/upgrades/0.15.0/copies`. Rerunning after a reset must not resurrect the preference. In-place changes must stop matching once applied. A series of actions is not transactional: rehearse on disposable data and restore the complete backup for rollback.
5. Run `node tests/run-all.js naming-contract` and `node tests/run-all.js settings-upgrade`, then [verify both real downloads](../../tiddlywiki-develop-with-playwright/SKILL.md#verify-a-draggable-migration). Keep the guide, ledger, working tiddler and tests in agreement; the ledger is not executable coverage.
