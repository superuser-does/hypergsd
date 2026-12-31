---
name: tiddlywiki-develop-with-playwright
description: Use when testing TiddlyWiki locally with Node or Playwright.
---

# Local TiddlyWiki verification

Start with the smallest check that exercises the behaviour. Use a browser for real interactions, layout, downloads and persistence. Deployment is not a normal test step.

1. **Edit sources locally** — plugin tiddlers in the plugin repository's `plugins/<name>/` folders; wiki content tiddlers in the wiki folder's `tiddlers/` directory.
2. **Verify headlessly** (fast, no browser) — parse checks and behaviour tests in node.
3. **Verify in a local browser** — prefer a generated offline file. Use a disposable server for sync-specific behaviour.
4. **Deployed wiki** — only for an explicitly requested check, never as a fixture.

Treat exported HTML as a test artefact, not a source file. Do not modify plugin members with `wiki.addTiddler()` in a running user wiki: saving creates a real override. Edit the owning repository plugin and rebuild. Never use a live wiki as the harness target, import user records as test data, rewrite a real `modified` timestamp or manage `$:/StoryList` as test cleanup.

## How to read TiddlyWiki docs

The official documentation is at https://tiddlywiki.com; the full source (core, editions — including the tw5.com docs — and the test suites) lives at https://github.com/TiddlyWiki/TiddlyWiki5. A local checkout of that repository, when available, is the best offline reference. Search before generating code:

```bash
grep -rn "firstnonempty" <TiddlyWiki5-checkout>/editions/tw5.com/tiddlers/
```

## Step 2: headless verification (node harness)

Use `tests/lib/harness.js`: `boot()` uses the family fixture, `boot("fixture-absent")` uses the core-only fixture, and `makeRender(wiki, doc, $tw)` renders with the standard global imports. Use `resetFixtures(wiki)`, `t(name, got, want)` and `finish(label)` rather than building another harness.

Run `node tests/run-all.js <substring>` for a focused check, `npm test` for all Node suites. The runner sets UTC; use `TZ=UTC` for direct runs. Browser scripts and benchmarks are separate. Keep probes in the configured scratch directory and resolve repository modules from the checkout. Do not point `boot()` at a user wiki.

- **Parse audit:** use `tests/stray-markup-test.js` for literal widget tags and stray `>` text. A pragma's `set` node holds its body unparsed; parse the body separately or render an actual call.
- **DOM assertions:** use `findByTag`, `findByClass` and `textOf`. fakeDOM elements have `.tag`, `.attributes` and `.children`, not `.tagName` or aggregate `.textContent`.
- **Actions:** find the actual widget and invoke its actions in scope, e.g. `checkbox.invokeActionString(checkbox.checkboxCheckActions, checkbox, {type: "click"})`. Assert the saved fields and, after refreshing, the rendered result; rendering alone does not run actions.

Caveats from real test runs:

- **Boot against a disposable wiki, never a real one**: set `$tw.boot.argv = ["<fixture-wiki-folder>"]`. Booting with an empty argv uses the process working directory as the wiki — if that is ever a real wiki root, the filesystem syncer writes every harness fixture tiddler into `tiddlers/`, where empty stubs can silently shadow plugin tiddlers.
- Widget constructors all report `constructor.name === "Widget"` (TW's prototypal style) — identify widgets by `parseTreeNode.tag`, never by class name.
- `action-navigate` uses `getBoundingClientRect`, which fakeDOM lacks. First check whether navigation should occur. A renamed setting can make a fixture silently use the default. For HyperGSD check `$:/config/hypergsd/creation/navigate-after/action` or `/project` under the same prefix. Use the browser to test navigation itself.
- Popup `$reveal type="popup"` needs state text of the form `(x,y,w,h)` — e.g. `wiki.addTiddler({title: "$:/state/popup/example", text: "(0,0,1,1)"})`.
- A pragma appearing mid-wikitext (after other content) is NOT processed — hoist `\procedure`/`\widget` blocks to the top of the harness text. The same bites runtime-registered clones: `addTiddler`ing a `\widget` body that still carries the file's `title:`/`tags:` header lines leaves the pragma inert — strip headers (everything through the first blank line) first.
- Write probe wikitext with `String.raw` or JSON-encode it. A lost backslash in `\procedure` can leave a button with no registered actions. Preserve `$` through shell quoting. Use the same Global imports and block/inline mode as the real caller.
- **`Error.stackTraceLimit` defaults to 10** — stacks captured in instrumentation get truncated mid-chain and look impossible (a widget refresh with no caller). Set `Error.stackTraceLimit = 60` before capturing.
- `$refresh` can skip all children and return `true`, or visit them and return `false`. Observe the child or instrument `refreshChildren`. Test scoped admission of a real write and a deletion, plus rejection of unrelated changes.
- **Refresh-map entries for never-created titles read as deletions** — `w.refresh({X: {title: X}})` without a prior `addTiddler(X)` makes `[!is[tiddler]]`-style runs match (the iterator resolves `wiki.getTiddler(X)` → null). For an "unrelated edit" benchmark/case, always addTiddler first — otherwise you are measuring the deletion path.
- **fakeDOM element nodes expose no aggregated textContent** — reading `.textContent` on an element returns undefined/empty; walk children recursively and collect text-node content. Also `JSON.stringify` on fakeDOM nodes throws (parentNode cycles) — never stringify a node subtree.
- **Run date-sensitive harnesses with `TZ=UTC`** — procedures that compare stored UTC date strings against the LOCAL calendar date disagree with `toISOString()`-built fixtures in any non-UTC zone, and passes can diverge between local and UTC midnight.
- **Array-valued assertions in test helpers are vacuously true** — a helper shaped `t(name, ok, extra)` with `if (!ok)` passes ANY array (arrays are truthy), so `[a, b]`-form assertions never fail. Guard with an explicit deep compare (`if (Array.isArray(ok)) ok = JSON.stringify(ok) === JSON.stringify(extra)`). When reviving or editing a stale test file, check the helper first — a suite that "passes" after a behaviour change may be silently vacuous.
- Confirm plugin presence in the booted fixture. Resolve broken links and check for stale auto-loaded folders before ignoring a boot warning. Compare the family and main-plugin-only cases.
- Trace a failing assertion to its contract. Compare the actual widget attributes, resolved Lingo text and written fields with the intended behaviour. Check structure as well as text, for example `<q>` elements have no quote characters in `textContent`. Do not change tests just to agree with the current implementation.
- **`wiki.filterTiddlers(filter, w, {variables})` does NOT bind those variables** — the third argument is not a variable-binding options bag; unresolved `<var>` references return `[]` silently while the logic under test is fine. Bind variables where the engine does: `wiki.makeWidget(parser, {variables: {...}})`, or `$let`/`$set` in the probe's wikitext. Symptom signature: a filter that works pasted into the wiki but "fails" headlessly with variables involved.
- **`enlist<var>` word-splits unquoted prose, and an attribute filtered transclusion keeps only the first word** — `{{{ [<x>!match[]] :else[enlist<fallback>] }}}` with fallback holding "Create tiddler X and add it" yields just "Create" (enlist treats its operand as a space-separated title list, splitting the sentence into words; attribute position then keeps only the first title). Use the variable title run `:else[<fallback>]` (one whole title), or `format:titlelist[]join[ ]` before enlisting. Symptom signature: a prose fallback renders as its first word, only in attribute position, and only for callers that pass no explicit value — shipped callers passing the parameter keep the fallback path unexercised, so the bug hides until a caller relies on it.
- **fakeDOM renders SVG image transclusions as fallback LETTER text** — glyph-bearing rows acquire stray letters before titles, and substring matching over row text can match link CLASS names as well. Match row identity by exact class on the identifying element, never by row-div substring.
- **Never print a filter-string variable as wikitext to probe it** — rendering `<<var>>` or `[<var>]` parses the value's brackets/`<refs>` as markup — `[tag[…]]` linkifies, a `<ref>` inside the value swallows following closers (one debug line can render literal `</$let>` text and "break" a healthy file). Probe such variables through `<$text text={{{ [<var>length[]] }}}/>` sinks or evaluate `[subfilter<var>]` and inspect the OUTPUT titles.

- **`$hgsd.pick`'s popup state title is `pick-<id>-<currentTiddler>`** — currentTiddler at the pick's render position, NOT the pick's write target. To open a picker's dropdown in fakeDOM, derive the title from the ambient currentTiddler; when unsure, walk the rendered tree for `$reveal type="popup"` widgets and read `getAttribute("state")` instead of guessing (the same walk lists every popup title a surface renders, the quick way to audit gate prefixes).
- Native `list` and `tags` fields serialise multi-word titles with brackets; arbitrary fields may not. Use the real write path or `$tw.utils.stringifyList` for a custom list. Check both stored data and the consumer’s `get[field]enlist-input[]` results.
- **Core `<<tag>>` pills open `<<qualify "$:/state/popup/tag">>`** (via `$:/core/ui/TagTemplate`) — a popup prefix OUTSIDE `$:/state/popup/pick-`. Any `$refresh` gate whose subtree renders tag pills must admit `[prefix[$:/state/popup/tag]]` or the dropdown freezes shut while the pill itself renders fine.
- **Finding buttons by label inside the new-item modal:** the title row's create button and a create-and-add button ("create X and add") BOTH contain "create", so a substring search grabs the wrong one first. Match create-and-add by "and add", the pick Add button by exact textContent equality with "add".
- **The lingo family-count test counts the MERGED namespace across every plugin's language files** — a new lingo key in any SUB-plugin's `.multids` bumps the main lingo-test's count expectation just like a main-plugin key would; check which file the key landed in before "fixing" the count.
- For the new-item modal follow `tests/context-inherit-test.js`. Pass the real `tm-modal` parameters to a block transclusion of `$:/plugins/yan/hypergsd/ui/new-gsd-modal`. Check `$:/temp/hypergsd/creation/state`, `data` and `title` under the same prefix. Verify `gsd-status-update` on the caller separately from `gsd-status` on the new item.

## Step 3: local browser testing

Build the working site with `npm run build:site:dev` and open `output/dev/index.html` in a fresh browser context. Check `git status` before and after: a build can schedule a `$:/StoryList` save. Both `serve:site:dev` and `serve:site:release` can save directly to source. Use a disposable checkout for tests that need a server. Block network requests when checking a self-contained download.

### Verify a draggable migration

1. Run `node tests/run-all.js settings-upgrade`. Invoke the actual button in scope, not a reimplementation of its action string. Check for no writes on opening or previewing, cancellation, independent skips, an unmodified shadow, a real override and a blank destination. Verify timestamps and retained sources.
2. After building the site, run `node tests/settings-upgrade-browser.js`. If `playwright` is not locally resolvable, set `HGS_PLAYWRIGHT` to an installed Playwright or Playwright Core module with a compatible Chromium. Check the module resolves; avoid paths tied to a particular Node version.
3. Use the rendered link’s `dragstart` payload (`text/vnd.tiddler`) and dispatch `dragenter`, `dragover` and `drop` in each actual downloaded edition. Click **Import**, then operate the button **before reloading**. Injecting a tiddler object alone misses packaging and import defects.
4. Change a destination after preview and before confirmation. Check the stored records after cancellation and confirmation. Save the result, open that file in a fresh context, rerun, reset a copied preference and verify the reset survives a further run. Check a separate project window for scope regressions.

### Verify site documentation

Compare tag membership with the built wiki and follow links by destination. For [Vocabulary and API pages](../hypergsd-maintenance/references/naming-and-upgrades.md#vocabulary-and-api-pages), open `#Vocabulary`, scope to its `.tc-tiddler-frame[data-tiddler-title="Vocabulary"] .tc-tiddler-body`, check the direct description-list children and exercise tag changes without reloading. Ignore intentional sample code when scanning for leaked markup.

### Check responsive HyperGSD lists

- Reproduce the supplied data unchanged in a disposable edition. Test a phone width, both sides of the dashboard's one-to-two-column transition with the sidebar open and closed, and a wide desktop. Measure the actual row width; do not hard-code a viewport breakpoint from one theme. Share separate screenshots at the same scale, labelled with browser, viewport and column width.
- In a separate fixture compare short and long titles, a compound word, no contexts, two wide tags, a single multi-word tag, an unbroken identifier, an open picker and a reminder date without contexts. Check that wide rows still fit controls beside the title where space permits.
- Measure all visible direct children together in one browser evaluation so scrolling cannot invalidate comparisons. On narrow rows check that no control shares the title's vertical span. Count distinct text line positions with `Range.getClientRects()` as well as checking `scrollWidth` against `clientWidth`: a title squeezed to one letter per line can have zero overflow.
- After `npm run build:site:dev`, run `node tests/list-row-layout-browser.js firefox` and `node tests/list-row-layout-browser.js chromium` separately from `npm test`. Set `HGS_PLAYWRIGHT` to the Playwright module path if needed.

### Hand off a runnable test edition

Deliver a full project edition; reduced scratch wikis are for internal comparison. If the standard build lacks useful examples, copy the edition into a disposable directory without a `plugins/` folder. As in `scripts/edition.js`, pass each source plugin as `++<plugin-directory>` before the wiki path; do not stage copies. Use `--load` only on that disposable copy because the filesystem syncer can save writes. Seed a representative case and, if useful, an unaffected comparison. Set `$:/DefaultTiddlers` in the copy so the relevant views open on launch.

For JSON fixtures passed to `--load`, serialise `tags` and `list` with `$tw.utils.stringifyList` rather than supplying arrays. Verify tag membership and rendered rows in the export: a tiddler can load by title without its tags.

Build the single-file export with the edition's normal target. Open the exact export in a fresh browser session without injecting data or appending a navigation fragment. Check that the examples and controls are visible on launch, exercise the feature, and deliver the original export without saving browser changes into it.

For a local server check `npm run serve:site:dev` in the disposable checkout. Inspect the actual listening address and confirm that the expected source was loaded. A stale `plugins/` folder in the staged wiki may auto-load even when it is not listed in `tiddlywiki.info`.

**Server lifecycle:** track the process started for the review, keep its log, and stop that exact process afterwards. Verify the port is released; `EADDRINUSE` can leave an older wiki serving. After filesystem edits, restart the server, open a fresh page and verify a changed shadow's text before testing. UI edits on both development and release servers persist in the live wiki.

### Inspect a running page

In Playwright, use `page.evaluate` for wiki state and return the result. Use locators for what the reader sees and clicks. A standalone `renderText` result is not evidence of correct imports, layout or interaction in the mounted page.

```js
const terms = await page.evaluate(() => $tw.wiki.filterTiddlers("[tag[Vocabulary]!is[draft]]"));
const body = page.locator('.tc-tiddler-frame[data-tiddler-title="Vocabulary"] .tc-tiddler-body');
await body.locator("dl > dt").first().waitFor();
const displayed = await body.locator("dl > dt").allTextContents();
```

Compare `displayed` with `terms` for the flat-titled glossary. Select the right frame before locating a repeated label. Use `getByRole("tab", …)` for Settings tabs, not `button`. Prefer `fill`, `click`, `press` and actual drag events over writing a value directly. In a disposable context, verify both the visible update and the underlying state. Close the context rather than restoring a shared browsing session.

Navigate by dispatching `tm-navigate` on the NAVIGATOR widget — a rootWidget dispatch never reaches it (the handler lives on NavigatorWidget and services the event on its bubble-up path; walk the widget tree for `parseTreeNode.tag === "$navigator"` and dispatch there). Reveal/picker refreshes are synchronous, but give the page ~500–800 ms after clicks before asserting.

## Print and visual checks

Use `page.emulateMedia({media: "print"})` to test the cascade. Inspect the screenshot and computed geometry. Browser emulation still paints backgrounds; verify the print output separately when that matters. See [Stylesheets and print layout](../tiddlywiki-mechanics/references/stylesheets.md#print-layout).

Use a fresh browser context between independent cases. Within a case, preserve the same page when checking live refresh. A hash-only navigation does not restart the wiki or prove persistence.

Browser-side fixture traps (all bitten in practice):

- When comparing fragment bodies in a disposable browser, use `new $tw.Tiddler(member, {text})` with the original member. A `{title, text}` override drops registration tags and can make a variant look faster by removing the fragment. Confirm the fragment renders in both variants.
- A crashed page (TiddlyWiki's internal-error modal) plus a `page.goto` can leave the CLI in "does not handle the modal state" — `close` + `open` a fresh session rather than fighting it.
- A dirty page may prompt on reload. For persistence checks, save an offline copy and open the saved file in a fresh context. Do not dismiss prompts on a user’s wiki.
- Keep the element handle returned by `page.addStyleTag({content: css})` and remove only that node. A text match can remove the plugin stylesheet as well.
- CSS nesting defeats `Element.matches()`-based rule attribution: a stylesheet walker that recurses into `r.cssRules` skips parent rules carrying their own declarations, and Chromium returns nested selectors unresolved, so `el.matches(r.selectorText)` throws or misses for nested rules. When the question is "which rule sets this property", scan every rule's `cssText` for the declaration and filter candidates by hand instead of matching selectors against the element.
- Capture one state per `run-code`: set the viewport, navigate via the navigator widget, wait for the expected visible element, then measure and screenshot. Do not write `$:/StoryList` to navigate a live wiki.

## Step 4: deployed wikis

Only use a deployed server if specifically authorised. Verify the target and keep the session read-only unless the user asked for an edit. Stop at an authentication prompt for the supported sign-in flow. Never put credentials, reusable profiles or snapshots in the repository.

## Playwright troubleshooting

### Session management

```bash
playwright-cli -s=local open http://localhost:8080/ --headed   # reopen if lost
playwright-cli list                                             # list sessions
playwright-cli -s=local close                                   # close session
```

### Modal and dialog interference

Distinguish a DOM modal from a browser dialog. Locate the modal’s own cancel or close button; do not assume Escape is bound. Handle an expected confirmation once, checking its message before accepting. Never blindly dismiss drafts or discard changes. For unexpected prompts, stop and inspect the page or start a fresh disposable session.

### Locator conflicts

When multiple elements match, use role locators or scope to the container:

```bash
playwright-cli -s=local click "getByRole('button', { name: 'example', exact: true })"
playwright-cli -s=local click ".tc-modal-body select:first-of-type"
```

### Complex tests

For multi-step tests use `--filename` with a `.js` file containing a single `async page => { ... }` (avoids shell escaping):

```bash
playwright-cli -s=local run-code --filename="$TMPDIR/my-test.js"
```
