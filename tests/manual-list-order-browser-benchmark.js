"use strict";

// Compare two disposable site servers: node tests/manual-list-order-browser-benchmark.js BASE CHANGED
const assert = require("node:assert/strict");
const {chromium} = require(process.env.HGS_PLAYWRIGHT || "playwright");
const record = "$:/keepstate/hypergsd/list-order/GSD/Dashboard/$:/plugins/yan/hypergsd/ui/lists/next-action-list";
const view = "$:/config/hypergsd/Lists/views/GSD/Dashboard/Next actions";
const count = 360;
const rowTitle = number => "Order benchmark " + String(number).padStart(3, "0");
const median = values => values.slice().sort((left, right) => left - right)[Math.floor(values.length / 2)];

async function prepare(browser, url) {
  const page = await browser.newPage({viewport: {width: 1250, height: 900}});
  await page.route(/\/recipes\/default\/tiddlers\//, route =>
    ["PUT", "DELETE"].includes(route.request().method()) ? route.fulfill({status: 204}) : route.continue());
  await page.goto(url + "/#GSD/Dashboard");
  await page.waitForFunction(() => window.$tw?.rootWidget);
  await page.evaluate(({count, titles, view}) => {
    const wiki = $tw.wiki;
    wiki.filterTiddlers("[prefix[Order fixture ]] [[Manual order project]] [[Manual order inline fixture]]").forEach(title => wiki.deleteTiddler(title));
    wiki.addTiddler({title: "$:/config/DragAndDrop/Enable", text: "yes"});
    const projects = Array.from({length: 12}, (_, number) => ({title: "Order benchmark project " + number, tags: ["$:/GSD/Project"], gsd_complete: "false", gsd_status: "active"}));
    wiki.addTiddler({title: view, "hgsd-group": "$:/plugins/yan/hypergsd/ui/group-by/project"});
    wiki.addTiddlers(projects.concat(Array.from({length: count}, (_, number) => ({
      title: titles[number], tags: ["$:/GSD/Action"], gsd_complete: "false", gsd_status: "next", gsd_project: projects[number % projects.length].title
    }))));
    window.nativeTiming = {};
    document.addEventListener("dragstart", () => {
      const start = performance.now();
      requestAnimationFrame(() => { nativeTiming.start = performance.now() - start; });
    }, true);
    document.addEventListener("drop", () => { nativeTiming.drop = performance.now(); }, true);
  }, {count, titles: Array.from({length: count}, (_, number) => rowTitle(number)), view});
  await page.locator("a.gsd-list-item-title").filter({hasText: rowTitle(0)}).waitFor();
  return page;
}

async function setOrder(page, hasOrder) {
  await page.evaluate(({record, titles, hasOrder}) => {
    if (hasOrder) $tw.wiki.addTiddler({title: record, list: titles});
    else $tw.wiki.deleteTiddler(record);
    return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, {record, hasOrder, titles: Array.from({length: count}, (_, number) => rowTitle(count - 1 - number))});
}

async function openDashboard(page) {
  return page.evaluate(count => {
    const markup = '<$importvariables filter="[[$:/core/ui/PageMacros]] [all[shadows+tiddlers]tag[$:/tags/Macro]] [all[shadows+tiddlers]tag[$:/tags/Global]] [all[shadows+tiddlers]tag[$:/tags/Global/View]]"><$transclude $tiddler="GSD/Dashboard" $mode="block"/></$importvariables>';
    const template = $tw.wiki.parseText("text/vnd.tiddlywiki", markup);
    const mount = document.createElement("div");
    mount.className = "tc-tiddler-body";
    document.querySelector('.tc-tiddler-frame[data-tiddler-title="GSD/Dashboard"]').append(mount);
    const start = performance.now();
    const widget = $tw.wiki.makeWidget(template, {document, parentWidget: $tw.rootWidget, variables: {currentTiddler: "GSD/Dashboard"}});
    widget.render(mount);
    mount.getBoundingClientRect();
    const elapsed = performance.now() - start;
    if ([...mount.querySelectorAll("a.gsd-list-item-title")].filter(node => /^Order benchmark \d/.test(node.textContent)).length !== count) throw Error("Missing dashboard rows");
    widget.destroy({removeDOMNodes: true});
    mount.remove();
    return elapsed;
  }, count);
}

async function drag(page, changed, hasOrder) {
  await page.evaluate(() => { nativeTiming = {}; });
  const section = page.locator('.tc-tiddler-frame[data-tiddler-title="GSD/Dashboard"]');
  const link = number => section.locator("a.gsd-list-item-title").filter({hasText: rowTitle(number)});
  const source = link(changed && hasOrder ? 0 : 24);
  const target = link(changed && hasOrder ? 24 : 0);
  await source.evaluate(element => element.scrollIntoView({block: "center"}));
  const start = await source.boundingBox(), finish = await target.boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  const end = [finish.x + finish.width / 2, finish.y + finish.height / 2];
  await page.mouse.move(...end, {steps: 4});
  await page.mouse.move(...end);
  if (!changed) await page.keyboard.press("Escape");
  const expected = changed && hasOrder ? rowTitle(0) : rowTitle(24);
  if (changed) await page.evaluate(({expected, other}) => {
    const getGroup = () => document.querySelector('[data-hgsd-order-group-title="Order benchmark project 0"]');
    const observer = new MutationObserver(() => {
      const rows = [...(getGroup()?.querySelectorAll("a.gsd-list-item-title") ?? [])].map(element => element.textContent);
      if (rows.indexOf(expected) >= 0 && rows.indexOf(expected) < rows.indexOf(other)) {
        nativeTiming.visible = performance.now() - nativeTiming.drop;
        observer.disconnect();
      }
    });
    observer.observe(document.querySelector('.tc-tiddler-frame[data-tiddler-title="GSD/Dashboard"]'), {subtree: true, childList: true});
  }, {expected, other: hasOrder ? rowTitle(24) : rowTitle(0)});
  await page.mouse.up();
  await page.waitForFunction(changed => Number.isFinite(nativeTiming.start) && (!changed || Number.isFinite(nativeTiming.visible)), changed, {timeout: 3000});
  return page.evaluate(() => ({start: nativeTiming.start, visible: nativeTiming.visible}));
}

(async () => {
  const urls = process.argv.slice(2);
  assert.equal(urls.length, 2, "Supply the base and changed server URLs");
  const browser = await chromium.launch();
  try {
    const pages = [await prepare(browser, urls[0]), await prepare(browser, urls[1])];
    for (const hasOrder of [false, true]) {
      const results = [{open: [], start: [], drop: []}, {open: [], start: [], drop: []}];
      for (let pass = 0; pass < 9; pass++) {
        for (const index of pass % 2 ? [1, 0] : [0, 1]) {
          const page = pages[index];
          await page.bringToFront();
          await setOrder(page, hasOrder);
          const open = await openDashboard(page);
          const timings = await drag(page, index === 1, hasOrder);
          if (pass > 1) {
            results[index].open.push(open);
            results[index].start.push(timings.start);
            if (index === 1) results[index].drop.push(timings.visible);
          }
        }
      }
      console.log(JSON.stringify({hasOrder, unit: "ms", runs: results, median: results.map(entry => Object.fromEntries(Object.entries(entry).map(([name, values]) => [name, values.length ? Number(median(values).toFixed(1)) : null])))}));
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
