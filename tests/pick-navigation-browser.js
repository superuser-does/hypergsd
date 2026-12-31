"use strict";

// node tests/pick-navigation-browser.js [offline edition]
const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.HGS_PLAYWRIGHT || "playwright");

async function run(browser, shortcut) {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(process.argv[2] || "output/dev/index.html").href);
  await page.waitForFunction(() => window.$tw?.rootWidget);
  const host = "Picker navigation check";
  await page.evaluate(host => {
    $tw.wiki.setText("$:/config/AnimationDuration", "text", null, "0");
    const action = {tags: ["$:/GSD/Action"], gsd_complete: "false", gsd_status: "next", gsd_project: host};
    $tw.wiki.addTiddlers([{...action, title: host}, ...Array.from({length: 30}, (_, index) =>
      ({...action, title: "Test result " + index + " with a title long enough to wrap onto a second line"}))]);
    $tw.wiki.setText("$:/StoryList", "list", null, [host]);
  }, host);
  const frame = page.locator(`.tc-tiddler-frame[data-tiddler-title="${host}"]`);
  const input = frame.getByRole("textbox", {name: "Depends on:", exact: true});
  await input.fill("Test result");
  const menu = frame.locator(".hgsd-pick-results");
  await menu.waitFor();
  assert.equal(await input.count(), 1, "results do not become part of the input name");
  const results = await menu.locator("[data-pick]").allTextContents();
  assert.equal(results.length, 30);
  const originalMenu = await menu.elementHandle();
  const pageTop = await page.evaluate(() => scrollY);
  for (const key of ["ArrowDown", "ArrowUp"]) {
    for (const title of key === "ArrowDown" ? results : [...results].reverse()) {
      await page.keyboard.press(key);
      await page.waitForFunction(title => document.querySelector(".hgsd-pick-results .tc-list-item-selected")?.textContent === title, title);
      assert(await originalMenu.evaluate(node => node.isConnected), "Arrow navigation must not rebuild the menu");
      assert(await menu.locator(".hgsd-pick-pane").evaluate(node => {
        const bounds = node.getBoundingClientRect();
        const selected = node.querySelector(".tc-list-item-selected").getBoundingClientRect();
        // The browser can round scrollTop to a whole pixel even with fractional line heights.
        return Math.round(selected.top - bounds.top) >= 0 && Math.round(bounds.bottom - selected.bottom) >= 0;
      }), key + ": " + title);
    }
    await page.keyboard.press(key);
    await menu.locator(".tc-list-item-selected").waitFor({state: "detached"});
  }
  assert.equal(await page.evaluate(() => scrollY), pageTop);
  assert(await input.evaluate(node => node.ownerDocument.activeElement === node));
  await page.keyboard.press(shortcut);
  await page.locator(".tc-modal-wrapper").waitFor();
  await menu.waitFor({state: "detached", timeout: 2000});
  assert.equal(await input.inputValue(), "Test result");
  assert.deepEqual(await page.evaluate(host => $tw.wiki.getTiddlerList(host, "gsd_prerequisites"), host), []);
  await page.close();
  console.log(shortcut, "passed");
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const shortcut of ["Alt+a", "Control+Alt+p"]) await run(browser, shortcut);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
