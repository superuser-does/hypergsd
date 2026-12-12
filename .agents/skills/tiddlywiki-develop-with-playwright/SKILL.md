---
name: tiddlywiki-develop-with-playwright
description: Develop and test TiddlyWiki tiddlers locally — edit sources, verify headlessly in node, verify in a local browser via Playwright, and only then deploy. Use when building or debugging TiddlyWiki plugins, wikitext or wiki content.
tools: ['bash']
---

Work locally first; a deployed wiki is only for final verification. Try the steps in order and move to the next only when the current one cannot answer the question:

1. **Edit sources locally** — plugin tiddlers in the plugin repository's `plugins/<name>/` folders; wiki content tiddlers in the wiki folder's `tiddlers/` directory.
2. **Verify headlessly** (fast, no browser) — parse checks and behaviour tests in node.
3. **Verify in the browser locally** — a local server + Playwright.
4. **Verify on a deployed server** (rarely) — final confirmation only.

Things you SHOULD AVOID:

1. DO NOT read or edit a saved single-file wiki (`index.html` and friends) directly — it is an export, not a source.
2. DO NOT use `$tw.wiki.addTiddler()` to modify **plugin** tiddlers on a running wiki — in-memory edits are ephemeral and, if saved, become shadow tiddlers that override the plugin files. Edit the source file under the plugin repository's root `plugins/` instead (never a staged or generated copy inside a wiki's `plugins/` folder), then restart the server (rule below).
3. DO NOT change the `modified` timestamp, or alter the content, of any real tiddler in the wiki's `tiddlers/` folder while testing. Test with scratch tiddlers and delete them when done.

## How to read TiddlyWiki docs

The official documentation is at https://tiddlywiki.com; the full source (core, editions — including the tw5.com docs — and the test suites) lives at https://github.com/TiddlyWiki/TiddlyWiki5. A local checkout of that repository, when available, is the best offline reference. Search before generating code:

```bash
grep -rn "firstnonempty" <TiddlyWiki5-checkout>/editions/tw5.com/tiddlers/
```

## Step 2: headless verification (node harness)

Boot the real TiddlyWiki core in node against the local source — no server, no browser. The harness pattern:

```javascript
// tests/<area>-test.js — reuse the shared harness lib when the project has one
// (boot, makeRender, textOf, resetFixtures, array-safe t/finish) rather than
// copying the boot block afresh.
const $tw = require("<TiddlyWiki5-checkout>/boot/boot.js").TiddlyWiki();
$tw.boot.suppressBoot = true; $tw.boot.argv = []; $tw.boot.startup();
const fd = require("<TiddlyWiki5-checkout>/core/modules/utils/fakedom.js");
const wiki = $tw.wiki, doc = fd.fakeDocument;
const fs = require("fs");

// load widget definitions (everything after the "\whitespace trim" line)
function body(p) {
  const raw = fs.readFileSync("<plugin-repo>/plugins/<plugin>/" + p, "utf8");
  return raw.substring(raw.indexOf("\n", raw.indexOf("\\whitespace")) + 1);
}
const defs = body("modules/widgets/example-widget.tid");

// fixture tiddlers
wiki.addTiddler({title: "Example", text: "x", tags: ["someTag"]});

// render wikitext (harness or file body) and inspect the fake DOM
function render(wikitext) {
  const parser = wiki.parseText("text/vnd.tiddlywiki", defs + "\n\n" + wikitext);
  const w = wiki.makeWidget(parser, {document: doc, parentWidget: $tw.rootWidget});
  const c = doc.createElement("div");
  w.render(c);
  return {w, c};
}
```

Use it for three classes of check:

**Parse-clean audit** — walk the parse tree for text nodes containing `</$` (unterminated tags) and any text starting with a stray `>`:

```javascript
(function walk(n){ if(!n) return; if(Array.isArray(n)) return n.forEach(walk);
  if(n.type==="text" && /<\/?\$|^>/.test(String(n.text))) console.log("STRAY:", JSON.stringify(n.text.slice(0,40)));
  if(n.children) walk(n.children); })(parser.tree);
```

The walk only sees top-level wikitext: a `\procedure`/`\widget` block parses to a
single `set` pragma node with its body stored unparsed (it is parsed only when
called). To audit procedure bodies, extract the text between the signature and
`\end` and parseText it separately.

**DOM assertions** — fakeDOM elements have `.tag` (not `.tagName`), `.attributes` and `.children`; text nodes have `.textContent` but avoid reading it on elements (its getter needs the `$tw` global). Collect options/buttons/etc.:

```javascript
const opts = [];
(function f(n){ if(!n||typeof n!=="object") return; if(Array.isArray(n)) return n.forEach(f);
  if(n.isTiddlyWikiFakeDom) { if(n.tag==="option") opts.push(n.attributes.value); if(n.children) f(n.children); } })(c.children);
```

**Action invocation** — find widgets by `parseTreeNode.tag`, then fire their action strings (`invokeActionString`, since action widgets never fire on render):

```javascript
let cb = null;
(function f(n){ if(!n||typeof n!=="object"||cb) return; if(Array.isArray(n)) return n.forEach(f);
  if("checkboxCheckActions" in n) cb = n; if(n.children) f(n.children); })(w.children);
cb.invokeActionString(cb.checkboxCheckActions, cb, {type: "click"});
// then assert on wiki.getTiddler(...)
```

Caveats from real test runs:

- **Boot against a disposable wiki, never a real one**: set `$tw.boot.argv = ["<fixture-wiki-folder>"]`. Booting with an empty argv uses the process working directory as the wiki — if that is ever a real wiki root, the filesystem syncer writes every harness fixture tiddler into `tiddlers/`, where empty stubs can silently shadow plugin tiddlers.
- Widget constructors all report `constructor.name === "Widget"` (TW's prototypal style) — identify widgets by `parseTreeNode.tag`, never by class name.
- `action-navigate` calls `getBoundingClientRect`, which fakeDOM lacks; patch it out on a rendered throwaway button instance if your action chain navigates.
- Popup `$reveal type="popup"` needs state text of the form `(x,y,w,h)` — e.g. `wiki.addTiddler({title: "$:/state/popup/example", text: "(0,0,1,1)"})`.
- A pragma appearing mid-wikitext (after other content) is NOT processed — hoist `\procedure`/`\widget` blocks to the top of the harness text. The same bites runtime-registered clones: `addTiddler`ing a `\widget` body that still carries the file's `title:`/`tags:` header lines leaves the pragma inert — strip headers (everything through the first blank line) first.
- **Probe-file escaping (the recurring one):** in JS probe files, `$` in strings needs NO escaping — write `$:/tags/Global` raw. A doubled `\\$` in source (a habit from shell heredocs) stays a literal backslash in the value, silently breaking every `$:/` lookup in the string (symptom: "Undefined widget", empty imports, filters matching nothing) while identical-looking code from a working file passes. When a probe misbehaves, `cat -A` the line and compare bytes against a known-good harness before trusting the logic.
- **`Error.stackTraceLimit` defaults to 10** — stacks captured in instrumentation get truncated mid-chain and look impossible (a widget refresh with no caller). Set `Error.stackTraceLimit = 60` before capturing.
- **`$refresh` return value ≠ gating:** refresh.js's permit branch is `return this.refreshChildren(...)` — a PERMITTED descent whose children changed nothing still returns false. When debugging refresh-gating widgets, instrument the filter evaluation, never the return value.
- **Refresh-map entries for never-created titles read as deletions** — `w.refresh({X: {title: X}})` without a prior `addTiddler(X)` makes `[!is[tiddler]]`-style runs match (the iterator resolves `wiki.getTiddler(X)` → null). For an "unrelated edit" benchmark/case, always addTiddler first — otherwise you are measuring the deletion path.
- **fakeDOM element nodes expose no aggregated textContent** — reading `.textContent` on an element returns undefined/empty; walk children recursively and collect text-node content. Also `JSON.stringify` on fakeDOM nodes throws (parentNode cycles) — never stringify a node subtree.
- **Run date-sensitive harnesses with `TZ=UTC`** — procedures that compare stored UTC date strings against the LOCAL calendar date disagree with `toISOString()`-built fixtures in any non-UTC zone, and passes can diverge between local and UTC midnight.
- **Array-valued assertions in test helpers are vacuously true** — a helper shaped `t(name, ok, extra)` with `if (!ok)` passes ANY array (arrays are truthy), so `[a, b]`-form assertions never fail. Guard with an explicit deep compare (`if (Array.isArray(ok)) ok = JSON.stringify(ok) === JSON.stringify(extra)`). When reviving or editing a stale test file, check the helper first — a suite that "passes" after a behaviour change may be silently vacuous.
- **Fixture-boot warnings about missing plugins are benign** when the fixture's `plugins/` folder symlinks/auto-loads the plugins anyway — folder auto-discovery loads every subfolder regardless of what `tiddlywiki.info` lists.
- **Battery drift after string/UI edits:** changes to labels, lingo keys and sidebar order surface in a test battery as stale expectations, not code bugs — check the live value before touching the plugin. Worked set: `<q>`-wrapped labels lose their quotation marks in textContent (assert the unquoted text PLUS a structural `q`-element check); renames move lingo keys and render targets; a thin-space `&#8201;` entity in a label breaks exact-equality checks; a config-tiddler rename silently no-ops a test's kill switch; and a sidebar block reorder via entry RETAGGING must also update the block tag-list `list` fields — stale lists make within-block order fall back to alphabetical silently. After moving lingo keys, run an orphan audit: `grep -rhoE '\$:/language/<plugin>/[A-Za-z0-9/]+' <sources> | sort -u` then check each resolves in a booted wiki (trailing-slash lingo bases and runtime-assembled keys are expected "orphans"). When sweeping battery results, grep `"^FAIL |FAILURES|Error:"` — a loose case-insensitive `fail|error|stray` pattern false-positives on passing output.
- **`wiki.filterTiddlers(filter, w, {variables})` does NOT bind those variables** — the third argument is not a variable-binding options bag; unresolved `<var>` references return `[]` silently while the logic under test is fine. Bind variables where the engine does: `wiki.makeWidget(parser, {variables: {...}})`, or `$let`/`$set` in the probe's wikitext. Symptom signature: a filter that works pasted into the wiki but "fails" headlessly with variables involved.
- **`enlist<var>` word-splits unquoted prose, and an attribute filtered transclusion keeps only the first word** — `{{{ [<x>!match[]] :else[enlist<fallback>] }}}` with fallback holding "Create tiddler X and add it" yields just "Create" (enlist treats its operand as a space-separated title list, splitting the sentence into words; attribute position then keeps only the first title). Use the variable title run `:else[<fallback>]` (one whole title), or `format:titlelist[]join[ ]` before enlisting. Symptom signature: a prose fallback renders as its first word, only in attribute position, and only for callers that pass no explicit value — shipped callers passing the parameter keep the fallback path unexercised, so the bug hides until a caller relies on it.
- **fakeDOM renders SVG image transclusions as fallback LETTER text** — glyph-bearing rows acquire stray letters before titles, and substring matching over row text can match link CLASS names as well. Match row identity by exact class on the identifying element, never by row-div substring.
- **Never print a filter-string variable as wikitext to probe it** — rendering `<<var>>` or `[<var>]` parses the value's brackets/`<refs>` as markup — `[tag[…]]` linkifies, a `<ref>` inside the value swallows following closers (one debug line can render literal `</$let>` text and "break" a healthy file). Probe such variables through `<$text text={{{ [<var>length[]] }}}/>` sinks or evaluate `[subfilter<var>]` and inspect the OUTPUT titles.
- **`pkill -f` on a server pattern can kill your own wrapper** — a bash command whose text contains both the pkill and the launcher line matches its own cmdline and dies with the fresh server. Kill by PID or run the pkill and the relaunch as separate commands — and after any restart, curl the server and check the SERVED content, not just the exit code. The subtler form hit three times in one session: `pgrep -f "listen port=8199" | head -1` returns YOUR OWN wrapper's PID first; killing it leaves the old server holding the port, the new server dies quietly on EADDRINUSE (its nohup log is the only witness), and every subsequent test runs against STALE content — "the fix doesn't work" that is really "the fix was never served". Reliable pattern: match the node binary path (`pgrep -f "bin/tiddlywiki"` — no wrapper carries it), kill every match, then curl and assert the SERVED content reflects the change before testing anything.

- **`$hgsd.pick`'s popup state title is `pick-<id>-<currentTiddler>`** — currentTiddler at the pick's render position, NOT the pick's write target. To open a picker's dropdown in fakeDOM, derive the title from the ambient currentTiddler; when unsure, walk the rendered tree for `$reveal type="popup"` widgets and read `getAttribute("state")` instead of guessing (the same walk lists every popup title a surface renders, the quick way to audit gate prefixes).
- **`get[field]` over an ARRAY-valued field joins with plain spaces, unquoted** — so `get[...]enlist-input[]` round-trips only titlelist-QUOTED strings, which is exactly what `$action-listops` writes. A fixture that `addTiddler`s a JS array directly into a list field splits multi-word titles silently (symptom: one pill per word, "ZZ two words" becomes pills "ZZ" and "two words"). Write list fixtures through the real UI paths (click the buttons) or store the titlelist string (`"[[ZZ two words]]"`) — and assert through `get[]enlist-input[]`, never by reading the raw field.
- **Core `<<tag>>` pills open `<<qualify "$:/state/popup/tag">>`** (via `$:/core/ui/TagTemplate`) — a popup prefix OUTSIDE `$:/state/popup/pick-`. Any `$refresh` gate whose subtree renders tag pills must admit `[prefix[$:/state/popup/tag]]` or the dropdown freezes shut while the pill itself renders fine.
- **Finding buttons by label inside the new-item modal:** the title row's create button and a create-and-add button ("create X and add") BOTH contain "create", so a substring search grabs the wrong one first. Match create-and-add by "and add", the pick Add button by exact textContent equality with "add".
- **The lingo family-count test counts the MERGED namespace across every plugin's language files** — a new lingo key in any SUB-plugin's `.multids` bumps the main lingo-test's count expectation just like a main-plugin key would; check which file the key landed in before "fixing" the count.
- **Rendering the new-item modal headlessly, as tm-modal would:** `makeWidget` with variables `{currentTiddler: "$:/temp/gsd-new-state", "gsd-type", "gsd-status", "gsd-complete", "gsd-update-status", "gsd-calling-tiddler"}` over a block transclusion of `$:/plugins/yan/hypergsd/ui/new-gsd-modal` (context-inherit-test.js is the worked shape). Modal pick popups derive from that currentTiddler, and state written to the temps (`gsd-new-title`, `gsd-new-state`, the `add-*` pick temps) is seen by the next fresh render — re-render per staged write rather than trying to drive the live widget.

## Step 3: local browser testing

### Hand off a runnable test edition

Use the full project edition for a preview someone else will try; a reduced scratch wiki is for internal comparison. If the standard build does not already exercise the feature, copy the edition and stage the current source plugins in a disposable directory. Import synthetic examples only into that copy: a CLI `--load` against a filesystem edition can persist writes. Seed a representative case and, where relevant, an unaffected comparison. Set `$:/DefaultTiddlers` in the disposable edition so the relevant views open without manual navigation; never reset `$:/StoryList` in a shared wiki.

Build the single-file export with the edition's normal target. Open the exact export in a fresh browser session without injecting data or appending a navigation fragment. Check that the examples and controls are visible on launch, exercise the feature, and deliver the original export without saving browser changes into it.

A TiddlyWiki node-server folder serves itself, and plugins auto-load: every subfolder of the wiki's `plugins/` directory is included as a plugin (no `tiddlywiki.info` changes needed). A repository that keeps its plugin sources outside the wiki stages them into that folder — the hypergsd repository's workflow is in the hypergsd-maintenance skill.

```bash
# start the local server (from the wiki folder)
tiddlywiki . --listen

# open a headed session (user can watch)
playwright-cli -s=local open http://localhost:8080/ --headed
```

**Background server + shutdown (standing rule):** a server started for a visual
review is session-scoped — run it detached with a log, and KILL IT when the
review is over. A forgotten `--listen` process holds port 8080 into the next
session, and every later "restart" dies quietly on EADDRINUSE while checks run
against the stale wiki (the nohup log is the only witness):

```bash
# start detached for a review session
(nohup tiddlywiki . --listen > /tmp/tw-serve.log 2>&1 &)
sleep 6 && curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8080/   # expect 200

# kill it at the end of the session — match the node binary path, never a
# pattern that also appears in your own wrapper's command line (see the pkill caveat above)
pgrep -af "bin/tiddlywiki"    # see what will die first
pkill -f "bin/tiddlywiki"
curl -s --max-time 2 -o /dev/null -w "%{http_code}" http://127.0.0.1:8080/ || echo "server down"
```


# reload after editing source files: RESTART the server (edits outside
# TiddlyWiki itself are not indexed until restart), then refresh in-place
# (~2s) instead of reopening:
playwright-cli -s=local run-code 'async page => {
  await page.evaluate(() => $tw.rootWidget.dispatchEvent({type: "tm-browser-refresh"}));
  await page.waitForTimeout(2000);
}'
```

**Restart rule:** any change made through the filesystem (editing a `.tid`, saving from your editor) requires a server restart before the wiki serves it. This includes any staged plugin copy inside the wiki's `plugins/` folder: re-stage it first, then restart (the hypergsd repository's staging commands are in the hypergsd-maintenance skill). Changes made through TiddlyWiki's own UI are saved into the wiki's `tiddlers/` folder live and need no restart.

**Real-data rule:** a local server serves the real wiki content and saves edits back to the wiki's `tiddlers/` folder. Never alter real tiddlers' content or `modified` timestamps while testing — create scratch tiddlers (distinctive titles help) and delete them afterwards:

```bash
# scratch tiddler for testing
playwright-cli -s=local run-code 'await page.evaluate(() => {
  $tw.wiki.addTiddler(new $tw.Tiddler({
    title: "ZZ-test-scratch",
    text: "scratch content"
  }));
});'

# clean up afterwards
playwright-cli -s=local run-code "await page.evaluate(() => \$tw.wiki.deleteTiddler('ZZ-test-scratch'));"
```

**Cleanup policy (standing rule):** delete the scratch tiddlers you created — and touch NOTHING else. `$:/StoryList` is the user's live list of OPEN tiddlers (their browsing session, shared by every browser window on the wiki). Never write, reset, "restore", or clear it; never close tiddlers on the user's behalf, including ones your navigation opened. An empty-looking story at session start is not a baseline — the user's own browser may have tiddlers open. Session teardown = scratch deletion only.

**run-code output:** `run-code` surfaces only the function's return value — `return await page.evaluate(...)` prints under `### Result`; `console.log` output does not appear in the command output, so read `.playwright-cli/console-*.log` for page-side logs instead of wondering whether the code ran.

### Inspecting wiki state

```bash
playwright-cli -s=local run-code 'const r = await page.evaluate(() => {
  return $tw.wiki.filterTiddlers("[all[tiddlers]tag[example]limit[5]]");
});
console.log(r);'
```

### Inspecting rendered output of a tiddler

```bash
playwright-cli -s=local run-code 'const html = await page.evaluate(() => {
  const title = "ZZ-test-scratch";
  return $tw.wiki.renderText("text/html", "text/vnd.tiddlywiki",
    $tw.wiki.getTiddlerText(title),
    {variables: {currentTiddler: title}});
});
console.log(html);'
```

### Live filter testing

```bash
playwright-cli -s=local run-code 'async page => {
  return JSON.stringify(await page.evaluate(() =>
    $tw.wiki.filterTiddlers("[tag[nonexistent]else[active]]")));
}'
```

### DOM locators and real interactions

```js
// a tiddler's visible frame (newest copy last — the story river can hold several)
const frames = Array.from(document.querySelectorAll(".tc-tiddler-frame"))
  .filter(x => x.getAttribute("data-tiddler-title") === title);
const fr = frames[frames.length - 1];

// rows: pick yours by title text inside the frame
const rows = Array.from(fr.querySelectorAll(".tc-tiddler-frame *"))
  .filter(r => (r.textContent || "").indexOf("ZZ-test-scratch") !== -1);

// typing into an edit-text input needs the native setter or TW sees nothing
const setVal = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
setVal.call(input, "new value");
input.dispatchEvent(new Event("input", {bubbles: true}));
```

Navigate by dispatching `tm-navigate` on the NAVIGATOR widget — a rootWidget dispatch never reaches it (the handler lives on NavigatorWidget and services the event on its bubble-up path; walk the widget tree for `parseTreeNode.tag === "$navigator"` and dispatch there). Reveal/picker refreshes are synchronous, but give the page ~500–800 ms after clicks before asserting.

## Print verification (media emulation + vision-model delegation)

`@media print` rules can be verified without the print dialog: `page.emulateMedia({media: "print"})` applies them in the live viewport (note: backgrounds still render — emulation is not the print pipeline's background-dropping). Take a full-page screenshot, then hand the images to a vision-model delegate with a concrete yes/no checklist per screenshot — cheaper than interpreting DOM dumps, and it catches cascade failures a headless harness cannot (a specificity/ordering bug once shipped green through fakeDOM tests and only the screenshot caught it). Reset with `{media: "screen"}`.

### Visual verification when the current model cannot view images

If the model in use reads images, view the screenshots yourself and skip this. When it does not, delegate the review to an image-capable subagent (glm-5.3-flash works): give its task the image paths to `read` plus numbered, literal questions with numeric targets ("measure the pixel gap between X and Y — target 4-6px"). Pixel forensics from a delegate caught what DOM probes missed twice in one session: a chevron whose svg BOX had clearance while its 29px-wide svg overlapped the text, and a mislabelled screenshot pair. Give it the intended design in one sentence so deviations have something to be measured against, and re-verify after each fix — first-round measurements also double as regression baselines.

Session-state persistence trap: one playwright session is ONE page — temp/state tiddlers, fold states and scroll survive every `run-code` invocation, and a hash-only `goto` does NOT reload the page (so boot-time plugin changes need a `close` + fresh `open`, not a `goto`). Before screenshotting a state, read the governing state tiddler and normalise it by clicking — an A/B pair captured against an assumed state comes out swapped and the delegate reports "inverted logic" for a working feature.

Browser-side fixture traps (all bitten in practice):

- `$tw.wiki.addTiddler()` in `page.evaluate` autosaves through the server: every fixture lands as a `.tid` in the SERVED wiki's `tiddlers/` folder — `git status` the wiki folder after any visual session and delete the fixtures.
- `$tw.wiki.addToStory()` from `page.evaluate` crashed a page ("Linked List only accepts string values") — set the story via `addTiddler({title: "$:/StoryList", list: [...titles], text: ""})`.
- `--listen credentials=` takes a FILE path (one `user:password` per line), not inline credentials; anonymous PUT stays 403.
- A crashed page (TiddlyWiki's internal-error modal) plus a `page.goto` can leave the CLI in "does not handle the modal state" — `close` + `open` a fresh session rather than fighting it.
- `page.reload()` on a TiddlyWiki page fires a `beforeunload` dialog (the syncer's change guard) and wedges the CLI in the same "does not handle the modal state" state — `dialog-dismiss` recovers, but prefer a fresh session over reloads; for a hard reload after a server restart, `close` + `open`.
- Scope injected `<style>` tags by `id` and remove only by `id`: cleanup by content match (`querySelectorAll("style")` plus a regex on `textContent`) deleted the PLUGIN's own stylesheet element — shipped rules contain the same class names as trial overrides — and the page then measured a broken cascade (the portion columns computed `display: block`), misdirecting the diagnosis. `page.addStyleTag({id: …})`, and remove exactly that id.
- CSS nesting defeats `Element.matches()`-based rule attribution: a stylesheet walker that recurses into `r.cssRules` skips parent rules carrying their own declarations, and Chromium returns nested selectors unresolved, so `el.matches(r.selectorText)` throws or misses for nested rules. When the question is "which rule sets this property", scan every rule's `cssText` for the declaration and filter candidates by hand instead of matching selectors against the element.
- Navigate, wait, measure and screenshot in ONE `run-code`: story navigation races `setViewportSize` (geometry read at 375px after the 1000px call had returned; a dashboard screenshot taken with the drawer still open over it), and a delegate reviewing such captures reports framing artefacts as defects. Build each capture state as one atomic evaluate: set viewport, navigate via the StoryList write, wait, assert the expected element is present, measure, screenshot — then move to the next state in a fresh atomic block.

## Step 4: deployed wikis

Only use a deployed server for final verification:

```bash
# persistent profile avoids re-authentication across sessions
playwright-cli -s=deployed open https://<wiki-host>/ --headed --profile=/tmp/playwright-wiki
```

If the page lands on a login screen, ask the user to authenticate in the visible browser window, then wait and re-check.

If a plugin tiddler has been corrupted and single-file HTML snapshots of the wiki exist, the original can be extracted from a snapshot's tiddler store:

```bash
python3 -c "
import re, json
with open('snapshot.html') as f:
    html = f.read()
m = re.search(r'<script class=\"tiddlywiki-tiddler-store\"[^>]*>(.*?)</script>', html, re.DOTALL)
data = json.loads(m.group(1))
for td in data:
    if td.get('title') == '\$:/plugins/Foo/ui/some-tiddler':
        print(td['text'])
"
```

## Playwright troubleshooting

### Session management

```bash
playwright-cli -s=local open http://localhost:8080/ --headed   # reopen if lost
playwright-cli list                                             # list sessions
playwright-cli -s=local close                                   # close session
```

### Modal and dialog interference

When a modal or draft dialog is open, most commands (click, eval, run-code) fail:

```bash
playwright-cli -s=local press Escape    # close modal
playwright-cli -s=local dialog-accept   # dismiss "discard changes?" (stacks — repeat as needed)
```

Draft dialogs accumulate during testing; if many stack up, accept in a loop or reload.

### Locator conflicts

When multiple elements match, use role locators or scope to the container:

```bash
playwright-cli -s=local click "getByRole('button', { name: 'example', exact: true })"
playwright-cli -s=local click ".tc-modal-body select:first-of-type"
```

### Complex tests

For multi-step tests use `--filename` with a `.js` file containing a single `async page => { ... }` (avoids shell escaping):

```bash
playwright-cli -s=local run-code --filename=/tmp/my-test.js
```
