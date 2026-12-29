"use strict";

// npm run build:site:dev && node tests/list-row-layout-browser.js [chromium|firefox]
// HGS_PLAYWRIGHT can point to the Playwright module bundled with playwright-cli.
const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const playwright = require(process.env.HGS_PLAYWRIGHT || "playwright");
const engine = playwright[process.argv[2] || "chromium"];

async function run(browser) {
  const page = await browser.newPage();
  await page.goto(pathToFileURL("output/dev/index.html").href + "#GSD/Dashboard");
  await page.waitForFunction(() => window.$tw?.rootWidget);
  await page.evaluate(() => {
    const action = {tags: ["$:/GSD/Action"], gsd_status: "next", gsd_complete: "false"};
    const contexts = ["ReferenceA", "ReferenceB"];
    const errands = ["On the morning commute", "At the local supermarket"];
    const identifier = "Warehouse".repeat(8);
    $tw.wiki.addTiddlers([
      ...[...contexts, ...errands, identifier].map(title => ({title, tags: ["GSD/Contexts"]})),
      {...action, title: "Buy milk"},
      {...action, title: "Description of Sample Action B", tags: [...action.tags, ...contexts]},
      {...action, title: "Buy some milk", tags: [...action.tags, ...errands]},
      {...action, title: "Check inventory", tags: [...action.tags, identifier]},
      {...action, title: "Check the reminder date", gsd_tickler_date: "20991231000000000"}
    ]);
  });
  const columns = page.locator('[data-tiddler-title="GSD/Dashboard"] .hgsd-portion-columns');
  const row = title => columns.locator(".gsd-list-item").filter({has: page.getByRole("link", {name: title, exact: true})});
  const tagged = row("Description of Sample Action B");
  const dated = row("Check the reminder date");
  await tagged.locator(".hgsd-contextualise > .tc-tag-label").nth(1).waitFor();
  await dated.locator('input[type="date"]').waitFor();

  const short = row("Buy milk");
  for (const width of [402, 320, 767, 1047, 1048, 3840]) {
    await page.setViewportSize({width, height: 900});
    for (const item of [short, tagged, dated]) {
      const layout = await item.evaluate(element => {
        const title = element.querySelector(":scope > .gsd-list-item-title");
        const text = document.createRange();
        text.selectNodeContents(title);
        const bounds = title.getBoundingClientRect();
        const controls = Array.from(element.children)
          .filter(child => child !== title && child.offsetWidth)
          .map(child => child.getBoundingClientRect());
        return {
          title: title.textContent,
          lines: new Set(Array.from(text.getClientRects(), rectangle => rectangle.top)).size,
          overflow: element.scrollWidth - element.clientWidth,
          narrow: element.clientWidth <= 28 * parseFloat(getComputedStyle(element).fontSize),
          fullWidth: Math.abs(bounds.width - element.clientWidth) < 1,
          inlineControls: controls.filter(control => control.bottom > bounds.top && control.top < bounds.bottom).length,
          controls: controls.length
        };
      });
      const label = width + "px: " + layout.title;
      assert.ok(layout.lines > 0 && layout.lines <= 3, label + " occupies " + layout.lines + " lines");
      assert.equal(layout.overflow, 0, label + " overflows");
      if (layout.narrow) {
        assert.ok(layout.fullWidth, label + " should fill the row");
        assert.equal(layout.inlineControls, 0, label + " should have its own line");
      } else if (width === 3840 || item === short) {
        assert.equal(layout.lines, 1, label);
        assert.equal(layout.inlineControls, layout.controls, label + " should keep controls inline");
      }
    }
  }

  await page.setViewportSize({width: 320, height: 900});
  const shopping = row("Buy some milk");
  const pills = shopping.locator(".hgsd-contextualise > .tc-tag-label");
  const stacked = await pills.evaluateAll(([first, second]) =>
    second.getBoundingClientRect().top >= first.getBoundingClientRect().bottom);
  assert.ok(stacked, "Two wide contexts should stack");
  await shopping.locator(".hgsd-contextualise > .gsd-button").click();
  await shopping.locator(".hgsd-contextualise input").first().waitFor();
  for (const item of [shopping, row("Check inventory")]) {
    assert.ok(await item.evaluate(element => element.scrollWidth <= element.clientWidth), "Contexts must fit the row");
  }
}

(async () => {
  const browser = await engine.launch();
  try {
    await run(browser);
    console.log("List row layout passed in " + engine.name());
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
