"use strict";

const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.HGS_PLAYWRIGHT || "playwright");

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({offline: true});
    await page.goto(pathToFileURL(process.argv[2] || "output/dev/index.html").href);
    await page.waitForFunction(() => window.$tw?.rootWidget);
    await page.evaluate(() => {
      $tw.wiki.addTiddler({title: "Cleanup example", tags: ["$:/GSD/Action"], gsd_complete: "true", gsd_comp_date: "20000101000000000"});
      $tw.wiki.setText("$:/StoryList", "list", null, ["GSD/Cleanup: completed items"]);
    });
    const body = page.locator('.tc-tiddler-frame[data-tiddler-title="GSD/Cleanup: completed items"] .tc-tiddler-body');
    const input = body.getByRole("spinbutton", {name: /Days before/});
    const archive = body.getByRole("button", {name: "Archive completed actions"});
    const saved = () => page.evaluate(() => $tw.wiki.getTiddlerText("$:/config/hypergsd/cleanup/minimum-days-since-completion"));
    await body.getByText("Cleanup skips actions and projects without a completion date.", {exact: true}).waitFor();
    await archive.waitFor();
    await input.fill("21");
    for (const value of ["-1", "1.5", "1e2", "2e2", "100000001", ""]) {
      await input.fill(value);
      assert.equal(await input.evaluate(node => node.validity.customError), false, value);
      assert.equal(await saved(), "21");
      assert.equal(await archive.isVisible(), false);
    }
    await input.blur();
    assert.equal(await input.inputValue(), "21");
    await archive.waitFor();
    await input.fill("0");
    await input.press("ArrowDown");
    assert.equal(await saved(), "0");
    await input.press("ArrowUp");
    assert.equal(await saved(), "1");
    console.log("Cleanup note, validation, archive visibility, blur and step controls passed");
  } finally {
    await browser.close();
  }
})();
