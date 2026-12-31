---
name: tiddlywiki-develop-with-playwright
description: Use when testing TiddlyWiki locally with Node or Playwright.
---

# Local TiddlyWiki verification

Edit the source, test in Node, then exercise a disposable local build. Use a deployed wiki only for an explicitly authorised check. Never edit generated HTML as source, shadow a plugin member in a user wiki or write/reset a user’s `$:/StoryList`. Tests that replace the story must run only on disposable copies. Use a fresh browser context rather than trying to restore a shared session.

## Headless verification (Node harness)

1. Use `tests/lib/harness.js`: `boot()` for the family, `boot("fixture-absent")` for core only, `makeRender` for normal imports. Check registration and fixture symlinks, including external dependencies. Never boot with empty argv: the syncer can write test tiddlers into the working directory.
2. Reproduce the failure on a mounted widget. Change one record, refresh and inspect children and saved fields. A gate can return true without updating children. A changed title that never existed looks like a deletion; create it before testing an unrelated change.
3. Run `node tests/run-all.js <substring>` then `npm test`. Use `TZ=UTC` for direct date-sensitive runs. Browser scripts run separately. Inspect `node tests/wiki-tests.js --show <case>` or `--show-after <case>` before changing snapshots. Compare the whole HTML, not just the first reported difference.
4. For `edition-build-test.js` compare `git ls-files -- plugins editions` with the working tree. Untracked additions are missing; unstaged deletions can cause `ENOENT`. Account for both ends of moves without disturbing unrelated staging. After a merge reproduce unexplained failures against the original parent in a disposable checkout before changing expectations.

Compare failing assertions with intended behaviour before changing expectations. For example, check the `<q>` element rather than expecting browser-generated quotes in `textContent`.

### Harness pitfalls

- Identify widgets by `parseTreeNode.tag`, not `constructor.name`. Invoke the actual button or keyboard in scope. Inspect its bound attributes and destination record. Use the harness’s array-aware `t`, not a truthiness check on arrays.
- In fakeDOM use `findByTag`, `findByClass`, `textOf` and `.attributes`. Element text is not aggregated; SVG fallbacks can add letters. Match by state, class or data attribute. Avoid serialising circular widget trees. `action-navigate` needs browser geometry: first verify whether navigation should occur.
- Use `String.raw` or JSON encoding for probes. Keep pragmas first, strip `.tid` headers, include the real imports, modal variables and block mode. A pragma body is stored unparsed: render an actual invocation and run `tests/stray-markup-test.js`.
- Pass a widget with bound variables to `wiki.filterTiddlers`; argument three is the source iterator. Inspect filter results or use `$text` for diagnostics, never render the filter string as markup. See [engine rules](../tiddlywiki-mechanics/SKILL.md) for title lists, actions and scope.
- Lingo counts cover merged namespaces across plugins. Trace direct keys, `<<lingo …>>` calls and dynamic suffixes before updating counts. Check the visible label and the accessible name under the same local `lingo-base`, including the trailing slash. For a tooltip assembled from translated fragments, test a title equal to a fragment: ordinary filter runs drop duplicate words; `:all` preserves them.

### Picker checks

- Use `tests/lib/picker.js`: `results`, `pick`, `addButton`, `click`, `accept`. Seed `$:/state/popup/pick-<id>-<currentTiddler>` with `(0,0,1,1)` or inspect `focusPopup`. The host can differ from the draft and write target. Pass all four modifier flags as false for unmodified fake key events.
- Exercise [the picker contracts](../hypergsd-maintenance/references/interactions.md#creation-and-pickers) with `node tests/run-all.js pick` and `node tests/pick-tags-test.js fixture-absent`. For the real modal use `tests/context-inherit-test.js`: match the exact Add or create-and-add control, not the modal’s own create button. Assert state before and after submission.
- Run `node tests/pick-navigation-browser.js` after building the site, or pass an offline HTML path. Set `HGS_PLAYWRIGHT` to a resolvable Playwright module if needed. Check long keyboard walks in both directions, unmoved page, background query retention and no accidental write when a modal shortcut fires.
- Use both a fine pointer and a touch browser context; verify `$:/info/browser/pointer-coarse` rather than inferring it from width. At desktop, 390 and 320 CSS pixels check focus, one accessible name per input, wrapping, popup bounds, scrolling, pills and removal. Exercise invalid then valid input in the same open box. Browser role checks are not a screen reader test.

## Local browser testing

Run `npm run build:site:dev` and open `output/dev/index.html`. Check `git status` before and after: a build can schedule a story save. Both site servers can write to source. Block network for standalone tests. Use the installed core and matching local TiddlyWiki docs when behaviour differs from published examples.

Scope locators to the intended frame or modal. Use `getByRole("tab", …)` for Settings. Drive real input and drag events; wait for visible state and verify `$tw.wiki` as well as the DOM. Dispatch `tm-navigate` on the navigator, not the root. A fragment URL can add to the existing story; clearing browser storage does not isolate a server wiki.

### Verify a draggable migration

1. Run `node tests/run-all.js upgrade-from-0.15.0`. Invoke the actual button in scope, not a reimplementation of its action string. Check for no writes on opening or previewing, cancellation, independent skips, an unmodified shadow, a real override and a blank destination. Verify timestamps and retained sources.
2. After building the site, run `node tests/upgrade-from-0.15.0-browser.js`. If `playwright` is not locally resolvable, set `HGS_PLAYWRIGHT` to an installed Playwright or Playwright Core module with a compatible Chromium. Check the module resolves; avoid paths tied to a particular Node version.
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

## Print and visual checks

Use `page.emulateMedia({media: "print"})` for computed print styles and `page.pdf({printBackground:true})` for paper layout. Capture one settled state at a time. Keep the same page for refresh tests and fresh contexts for independent cases. Check [print layout](../tiddlywiki-mechanics/references/stylesheets.md#print-layout) with background fills on and off.

- When comparing fragment bodies in a disposable browser, use `new $tw.Tiddler(member, {text})` with the original member. A `{title, text}` override drops registration tags and can make a variant look faster by removing the fragment. Confirm the fragment renders in both variants.
- A crashed page (TiddlyWiki's internal-error modal) plus a `page.goto` can leave the CLI in "does not handle the modal state" — `close` + `open` a fresh session rather than fighting it.
- A dirty page may prompt on reload. For persistence checks, save an offline copy and open the saved file in a fresh context. Do not dismiss prompts on a user’s wiki.
- Keep the element handle returned by `page.addStyleTag({content: css})` and remove only that node. A text match can remove the plugin stylesheet as well.
- CSS nesting defeats `Element.matches()`-based rule attribution: a stylesheet walker that recurses into `r.cssRules` skips parent rules carrying their own declarations, and Chromium returns nested selectors unresolved, so `el.matches(r.selectorText)` throws or misses for nested rules. When the question is "which rule sets this property", scan every rule's `cssText` for the declaration and filter candidates by hand instead of matching selectors against the element.

## Deployed wikis

Only use a deployed server if specifically authorised. Verify the target and keep the session read-only unless the user asked for an edit. Stop at an authentication prompt for the supported sign-in flow. Never put credentials, reusable profiles or snapshots in the repository.

## Playwright troubleshooting

Distinguish DOM modals from browser dialogs; use a real close button or a dialog handler as appropriate. After a crash reopen a clean session. For repeatable multi-step checks use `playwright-cli -s=local run-code --filename="$TMPDIR/probe.js"` with an `async page => { … }` file. Track sessions with `playwright-cli list` and close only your own session.
