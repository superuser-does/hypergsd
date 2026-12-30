"use strict";

// Run against a disposable Node-served site edition; the browser fixture is saved there.
// HGS_PLAYWRIGHT can point to the Playwright module bundled with playwright-cli.
const assert = require("node:assert/strict");
const {chromium} = require(process.env.HGS_PLAYWRIGHT || "playwright");
const url = process.argv[2];
assert.ok(url && ["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname), "Use a disposable loopback wiki; this test saves fixtures");
const view = "$:/config/hypergsd/Lists/views/GSD/Dashboard/Next actions";
const plugin = "$:/plugins/yan/hypergsd";
const record = "$:/keepstate/hypergsd/list-order/GSD/Dashboard/" + plugin + "/ui/lists/next-action-list";
const alpha = "Order fixture Alpha", bravo = "Order fixture Bravo", charlie = "Order fixture Charlie";
const delta = "Order fixture Delta", echo = "Order fixture Echo", project = "Manual order project";

async function run(browser) {
  const page = await browser.newPage({viewport: {width: 1350, height: 1150}});
  await page.goto(url + "/#GSD/Dashboard");
  await page.waitForFunction(() => window.$tw?.rootWidget);
  await page.addStyleTag({content: "* { scroll-behavior: auto !important; }"});
  await page.evaluate(({view, record, titles, previous}) => {
    const wiki = $tw.wiki;
    wiki.deleteTiddler(record);
    previous.forEach(title => wiki.deleteTiddler(title));
    wiki.addTiddler({title: "$:/config/DragAndDrop/Enable", text: "yes"});
    wiki.addTiddler({title: view, "hgsd-group": "none"});
    wiki.addTiddlers(titles.map(title => ({title, tags: ["$:/GSD/Action"], gsd_complete: "false", gsd_status: "next"})));
  }, {view, record, titles: [alpha, bravo, charlie], previous: [delta, echo, project]});
  const dashboard = page.locator('.tc-tiddler-frame[data-tiddler-title="GSD/Dashboard"]');
  const section = dashboard.locator(".tw-menu-list-item").filter({has: page.getByText("Next actions", {exact: true})}).first();
  const link = title => section.locator("a.gsd-list-item-title").filter({hasText: title});
  const visible = () => section.locator("a.gsd-list-item-title").allTextContents().then(titles => titles.filter(title => title.startsWith("Order fixture ")));
  await link(charlie).waitFor({timeout: 5000});
  assert.deepEqual(await visible(), [alpha, bravo, charlie]);
  await section.scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    const wiki = $tw.wiki, addTiddler = wiki.addTiddler;
    window.reorderProbe = {writes: [], changes: [], nativeStarts: 0, pageRefreshes: 0};
    wiki.addTiddler = function(tiddler) {
      reorderProbe.writes.push(tiddler.fields.title);
      return addTiddler.apply(this, arguments);
    };
    wiki.addEventListener("change", changes => reorderProbe.changes.push(Object.keys(changes)));
    $tw.hooks.addHook("th-page-refreshed", () => { reorderProbe.pageRefreshes++; });
    document.addEventListener("dragstart", () => reorderProbe.nativeStarts++, true);
  });
  const point = async locator => {
    return locator.evaluate(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const box = element.matches("a") && range.getClientRects()[0] || element.getBoundingClientRect();
      return [box.x + box.width / 2, box.y + box.height / 2];
    });
  };
  async function drag(source, targets, cancel = false, beforeRelease) {
    await source.hover({trial: true, timeout: 3000});
    const start = await point(source);
    await page.mouse.move(...start);
    await page.mouse.down();
    for (const target of targets) {
      const end = await point(target);
      await page.mouse.move(...end, {steps: 6});
      await page.mouse.move(...await point(target));
    }
    if (beforeRelease) await beforeRelease();
    if (cancel) await page.keyboard.press("Escape");
    await page.mouse.up();
  }
  async function dispatchDrag(source, target) {
    const sourceNode = await source.elementHandle();
    const targetNode = await target.elementHandle();
    return page.evaluate(({source, target}) => {
      const dataTransfer = new DataTransfer();
      const dispatch = (node, type) => node.dispatchEvent(new DragEvent(type, {bubbles: true, cancelable: true, dataTransfer}));
      dispatch(source, "dragstart");
      if ($tw.dragInProgress !== source) throw Error("Core did not start the title drag");
      const accepted = !dispatch(target, "dragover");
      if (accepted) dispatch(target, "drop");
      dispatch(source, "dragend");
      return accepted;
    }, {source: sourceNode, target: targetNode});
  }
  const row = link(alpha).locator("..");
  const restingRow = await row.boundingBox();
  const restingLink = await link(alpha).boundingBox();
  const restingNode = await row.elementHandle();
  const restingBackground = await row.evaluate(element => getComputedStyle(element).backgroundColor);
  await drag(link(charlie), [link(bravo), link(alpha)], true, async () => {
    const marker = section.locator(".tc-droppable.tc-dragover:has(> .hgsd-order-placeholder)");
    assert.equal(await marker.count(), 1);
    const style = await marker.evaluate(element => {
      const placeholder = element.querySelector(":scope > .tc-droppable-placeholder");
      const reference = document.createElement("div");
      reference.className = "tc-links-draggable-list tc-droppable tc-dragover";
      reference.style.position = "absolute";
      const corePlaceholder = document.createElement("span");
      corePlaceholder.className = "tc-droppable-placeholder";
      reference.append(corePlaceholder);
      element.append(reference);
      const border = node => {
        const style = getComputedStyle(node);
        return [style.borderTop, style.borderRight, style.borderBottom, style.borderLeft];
      };
      const result = {border: border(placeholder), nativeBorder: border(corePlaceholder), height: placeholder.getBoundingClientRect().height, nativeHeight: corePlaceholder.getBoundingClientRect().height, pointerEvents: getComputedStyle(placeholder).pointerEvents, background: getComputedStyle(element).backgroundColor};
      reference.remove();
      return result;
    });
    assert.deepEqual(style.border, style.nativeBorder);
    assert.match(style.border[0], /dashed/);
    assert.ok(style.height > 0);
    assert.equal(style.height, style.nativeHeight);
    assert.equal(style.pointerEvents, "none");
    assert.equal(style.background, restingBackground);
    assert.ok((await link(alpha).boundingBox()).y > restingLink.y);
    assert.equal(await row.evaluate((element, original) => element === original, restingNode), true);
    assert.deepEqual(await visible(), [alpha, bravo, charlie]);
  });
  assert.deepEqual(await page.evaluate(() => [reorderProbe.writes, reorderProbe.changes, reorderProbe.pageRefreshes]), [[], [], 0]);
  assert.ok(await page.evaluate(() => reorderProbe.nativeStarts > 0));
  assert.equal(await section.locator(".hgsd-order-placeholder").count(), 0);
  assert.deepEqual(await row.boundingBox(), restingRow);
  assert.deepEqual(await visible(), [alpha, bravo, charlie]);
  await drag(link(charlie), [link(alpha)]);
  await page.waitForFunction(record => $tw.wiki.tiddlerExists(record), record, {timeout: 3000});
  await page.waitForFunction(title => Array.from(document.querySelectorAll('.tc-tiddler-frame[data-tiddler-title="GSD/Dashboard"] a.gsd-list-item-title')).find(node => node.textContent.startsWith("Order fixture "))?.textContent === title, charlie);
  assert.deepEqual(await visible(), [charlie, alpha, bravo]);
  assert.deepEqual(await page.evaluate(() => reorderProbe.writes), [record]);
  assert.deepEqual(await page.evaluate(() => reorderProbe.changes), [[record]]);
  console.log("PASS native cancel: zero writes or changes; native drop: one record and one change batch");

  const saved = () => page.evaluate(record => $tw.wiki.getTiddlerList(record), record);
  const clearProbe = () => page.evaluate(() => { reorderProbe.writes.length = reorderProbe.changes.length = 0; });
  const writes = () => page.evaluate(() => reorderProbe.writes);
  const recordReady = async expected => {
    await page.waitForFunction(({record, titles}) => JSON.stringify($tw.wiki.getTiddlerList(record).filter(title => title.startsWith("Order fixture "))) === JSON.stringify(titles), {record, titles: expected}, {timeout: 3000});
    assert.deepEqual((await saved()).filter(title => title.startsWith("Order fixture ")), expected);
  };
  const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const end = section.locator(".hgsd-order-end");
  await clearProbe();
  await drag(link(bravo), [end]);
  assert.deepEqual(await writes(), []);
  await Promise.all([
    page.waitForResponse(response => response.ok() && response.request().method() === "PUT" && decodeURIComponent(response.url()).includes(record)),
    drag(link(charlie), [end])
  ]);
  await recordReady([alpha, bravo, charlie]);
  assert.deepEqual(await writes(), [record]);
  await settle();

  await page.reload();
  await page.addStyleTag({content: "* { scroll-behavior: auto !important; }"});
  await link(charlie).waitFor({timeout: 5000});
  await recordReady([alpha, bravo, charlie]);
  assert.deepEqual(await visible(), [alpha, bravo, charlie]);
  const reset = section.getByRole("button", {name: "reset to automatic sort", exact: true});
  const header = section.locator(".hgsd-list-header");
  const headerGeometry = () => header.evaluate(element => {
    const heading = element.querySelector(".gsd-list-heading").getBoundingClientRect();
    const button = element.querySelector(".hgsd-reset-list-order").getBoundingClientRect();
    return {headingRight: heading.right, headingBottom: heading.bottom, buttonLeft: button.left, buttonTop: button.top, buttonRight: button.right, headerRight: element.getBoundingClientRect().right};
  });
  await reset.waitFor();
  const wide = await headerGeometry();
  assert.ok(wide.buttonLeft > wide.headingRight && wide.buttonTop < wide.headingBottom);
  assert.ok(Math.abs(wide.headerRight - wide.buttonRight) < 1);
  const narrowStyle = await page.addStyleTag({content: ".hgsd-list-header:has(.hgsd-reset-list-order) { inline-size: 15ch; }"});
  const narrow = await headerGeometry();
  assert.ok(narrow.buttonTop >= narrow.headingBottom);
  assert.ok(Math.abs(narrow.headerRight - narrow.buttonRight) < 1);
  await narrowStyle.evaluate(element => element.remove());
  await reset.click();
  await page.waitForFunction(record => !$tw.wiki.tiddlerExists(record), record);
  console.log("PASS end-of-list drop, unchanged end drop, server reload and reset");


  const sort = plugin + "/ui/sort-by/title-desc";
  await page.evaluate(({view, project, alpha, charlie, delta, echo, sort, plugin}) => {
    const wiki = $tw.wiki;
    wiki.addTiddler({title: project, tags: ["$:/GSD/Project"], gsd_complete: "false", gsd_status: "active"});
    for (const title of [alpha, charlie, delta, echo]) {
      wiki.addTiddler(new $tw.Tiddler(wiki.getTiddler(title), {title, gsd_complete: "false", gsd_status: "next", tags: ["$:/GSD/Action"], gsd_project: [alpha, charlie].includes(title) ? project : ""}));
    }
    wiki.addTiddler({title: view, "hgsd-group": plugin + "/ui/group-by/project", "hgsd-sort": sort});
  }, {view, project, alpha, charlie, delta, echo, sort, plugin});
  const group = section.locator('[data-hgsd-order-group-title="' + project + '"]');
  const ungrouped = section.locator('[data-hgsd-order-group="ungrouped"]');
  await group.waitFor({timeout: 5000});
  assert.deepEqual(await group.locator("a.gsd-list-item-title").allTextContents(), [charlie, alpha]);
  await drag(link(alpha), [link(echo)]);
  assert.deepEqual(await saved(), []);
  await drag(link(alpha), [link(charlie)]);
  await recordReady([echo, delta, alpha, bravo, charlie]);
  await settle();
  assert.deepEqual(await group.locator("a.gsd-list-item-title").allTextContents(), [alpha, charlie]);
  await drag(link(echo), [ungrouped.locator(".hgsd-order-end")]);
  await recordReady([delta, bravo, alpha, echo, charlie]);
  await settle();
  assert.deepEqual(await group.locator("a.gsd-list-item-title").allTextContents(), [alpha, charlie]);

  await drag(link(charlie), [link(alpha)], false, () => page.evaluate(title => {
    const wiki = $tw.wiki;
    wiki.addTiddler(new $tw.Tiddler(wiki.getTiddler(title), {gsd_project: ""}));
  }, charlie));
  await recordReady([delta, bravo, alpha, echo, charlie]);
  await page.evaluate(({title, project}) => $tw.wiki.addTiddler(new $tw.Tiddler($tw.wiki.getTiddler(title), {gsd_project: project})), {title: charlie, project});

  const offline = await page.evaluate(() => $tw.wiki.renderTiddler("text/plain", "$:/plugins/tiddlywiki/tiddlyweb/save/offline"));
  const offlinePage = await browser.newPage();
  await offlinePage.route("http://order-fixture.test/", route => route.fulfill({contentType: "text/html", body: offline}));
  await offlinePage.goto("http://order-fixture.test/#GSD/Dashboard");
  await offlinePage.locator('.tc-tiddler-frame[data-tiddler-title="GSD/Dashboard"] .hgsd-reset-list-order').waitFor({timeout: 5000});
  assert.deepEqual((await offlinePage.evaluate(record => $tw.wiki.getTiddlerList(record), record)).filter(title => title.startsWith("Order fixture ")), [delta, bravo, alpha, echo, charlie]);
  await offlinePage.close();

  await page.evaluate(() => {
    const editor = document.createElement("textarea");
    editor.id = "manual-order-editor-probe";
    editor.style.cssText = "position: fixed; inset: auto 40px 30px auto; width: 250px; height: 3em; z-index: 9999";
    document.body.append(editor);
  });
  const editor = page.locator("#manual-order-editor-probe");
  await drag(link(alpha), [editor]);
  assert.match(await editor.inputValue(), /Order fixture Alpha/);
  await editor.evaluate(element => element.remove());
  await recordReady([delta, bravo, alpha, echo, charlie]);
  await link(alpha).click();
  await page.locator('.tc-tiddler-frame[data-tiddler-title="' + alpha + '"]').waitFor();
  console.log("PASS grouped moves, stale/cross-group rejection, single-file persistence, native editor drop and title navigation");

  const firstContext = "@AO", secondContext = "@BO";
  await page.evaluate(({view, record, firstContext, secondContext, alpha, bravo, charlie}) => {
    const wiki = $tw.wiki;
    for (const title of [firstContext, secondContext]) wiki.addTiddler({title, tags: ["GSD/Contexts"]});
    for (const [title, contexts] of [[alpha, [firstContext, secondContext]], [bravo, [firstContext]], [charlie, [secondContext]]]) {
      wiki.addTiddler(new $tw.Tiddler(wiki.getTiddler(title), {tags: ["$:/GSD/Action", ...contexts]}));
    }
    wiki.deleteTiddler(record);
    wiki.addTiddler({title: view, "hgsd-group": "$:/plugins/yan/hypergsd-contexts/ui/group-by/context"});
  }, {view, record, firstContext, secondContext, alpha, bravo, charlie});
  const context = title => section.locator('[data-hgsd-order-group-title="' + title + '"]');
  const contextLink = (name, title) => context(name).locator("a.gsd-list-item-title").filter({hasText: title});
  await contextLink(secondContext, alpha).waitFor({timeout: 5000});
  assert.equal(await dispatchDrag(contextLink(firstContext, alpha), contextLink(secondContext, charlie)), false);
  assert.deepEqual(await saved(), []);
  assert.deepEqual(await context(secondContext).locator("a.gsd-list-item-title").allTextContents(), [alpha, charlie]);
  assert.equal(await dispatchDrag(contextLink(secondContext, charlie), contextLink(secondContext, alpha)), true);
  await recordReady([charlie, bravo, alpha, delta, echo]);

  const inlineHost = "Manual order inline fixture";
  await page.evaluate(({title, alpha, bravo}) => {
    $tw.wiki.filterTiddlers("[prefix[$:/keepstate/hypergsd/list-order/" + title + "/]]").forEach(record => $tw.wiki.deleteTiddler(record));
    const filter = "[[" + alpha + "]] [[" + bravo + "]]";
    $tw.wiki.addTiddler({title, text: "<div style='display:grid;grid-template-columns:repeat(2,1fr)'>\n\n" +
      '<$hgsd.list list-heading="First inline list" list-filter="' + filter + '" />\n\n' +
      '<$hgsd.list list-heading="Second inline list" list-filter="' + filter + '" />\n\n</div>'});
  }, {title: inlineHost, alpha, bravo});
  await page.goto(url + "/#" + encodeURIComponent(inlineHost));
  const inline = page.locator('.tc-tiddler-frame[data-tiddler-title="' + inlineHost + '"]');
  const inlineLink = (list, title) => inline.locator(".hgsd-order-rows").nth(list).locator("a.gsd-list-item-title").filter({hasText: title});
  const inlineRecords = () => page.evaluate(title => $tw.wiki.filterTiddlers("[prefix[" + "$:/keepstate/hypergsd/list-order/" + title + "/]]"), inlineHost);
  await inlineLink(1, alpha).waitFor({timeout: 5000});
  assert.equal(await dispatchDrag(inlineLink(0, bravo), inlineLink(1, alpha)), false);
  assert.deepEqual(await inlineRecords(), []);
  await page.evaluate(() => {
    const prototype = $tw.modules.execute("$:/plugins/yan/hypergsd/modules/widgets/ordered-list.js")["hgsd-ordered-list"].prototype;
    const getTiddlerList = prototype.getTiddlerList;
    window.refreshedOrders = [];
    prototype.getTiddlerList = function() {
      refreshedOrders.push(this.getVariable("manual-order-title"));
      return getTiddlerList.call(this);
    };
  });
  assert.equal(await dispatchDrag(inlineLink(1, bravo), inlineLink(1, alpha)), true);
  await settle();
  const records = await inlineRecords();
  assert.equal(records.length, 1);
  assert.match(records[0], /\/inline\/Second inline list-/);
  assert.deepEqual(await page.evaluate(() => [...new Set(refreshedOrders)]), records);
  assert.deepEqual(await inline.locator(".hgsd-order-rows").nth(0).locator("a.gsd-list-item-title").allTextContents(), [alpha, bravo]);
  await page.evaluate(() => $tw.wiki.addTiddler({title: "$:/config/DragAndDrop/Enable", text: "no"}));
  await settle();
  assert.equal(await dispatchDrag(inlineLink(0, bravo), inlineLink(0, alpha)), false);
  assert.deepEqual(await inlineRecords(), records);
  await page.evaluate(() => $tw.wiki.deleteTiddler("$:/config/DragAndDrop/Enable"));
  console.log("PASS duplicate occurrences stay in their own group/list, only the affected order refreshes, and core can disable drag targets");
  await inline.locator(".hgsd-order-rows").first().locator('.gsd-list-item').filter({hasText: bravo}).locator('input[data-hgsd-action="complete"]').click();
  await page.waitForFunction(title => $tw.wiki.getTiddler(title).fields.gsd_complete === "true", bravo, {timeout: 3000});
  assert.deepEqual(await inlineRecords(), records);
  console.log("PASS row completion control still works without touching the saved order");
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
