"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.HGS_PLAYWRIGHT || "playwright");
const title = "Migrating from HyperGSD 0.15.0";
const original = "$:/config/hypergsd/list-view/GSD drawer actions/Actions";
const destination = "$:/config/hypergsd/Lists/views/GSD drawer actions/Actions";
const journal = "$:/config/hypergsd/upgrades/0.15.0/copies";
const group = "$:/plugins/yan/hypergsd/ui/group-by/project";
const fixtures = [
  {title: original, "hgsd-group": group, text: "", modified: "20230501093000000"},
  {title: "$:/language/hypergsd/Settings/PanelModal/PortionFull", text: "Lower band"},
  {title: "$:/tags/hypergsd/Complete/Warning", list: ["B", "A"], text: ""},
  {title: "$:/example/Drawers/GSD", text: "[tag[$:/tags/hypergsd/Strip]]"},
  {title: "Example project", tags: ["$:/GSD/Project"], gsd_status: "active", gsd_complete: "false"},
  {title: "Example action", tags: ["$:/GSD/Action"], gsd_project: "Example project", gsd_status: "next", gsd_complete: "false"}
];

async function run(browser, directory) {
  const errors = [];
  async function open(file, story) {
    const page = await browser.newPage({acceptDownloads: true});
    page.setDefaultTimeout(8000);
    page.on("pageerror", error => errors.push(error.message));
    await page.route(/^https?:/, route => route.abort());
    await page.goto(pathToFileURL(file).href + "#" + encodeURIComponent(story));
    await page.waitForFunction(() => window.$tw?.rootWidget && document.querySelector(".tc-page-container"));
    return page;
  }
  async function save(page, file, records = []) {
    const html = await page.evaluate(records => {
      $tw.wiki.addTiddlers(records);
      return $tw.wiki.renderTiddler("text/plain", "$:/core/save/all");
    }, records);
    fs.writeFileSync(file, html);
  }
  const downloadTitle = "Download a full wiki with HyperGSD";
  const site = await open(path.resolve("output/dev/index.html"), downloadTitle);
  const migration = await site.evaluate(title => $tw.wiki.getTiddler(title)?.getFieldStrings(), title);
  assert(migration, "The site must contain the draggable migration tiddler");
  assert.match(migration.text, /<\$button/);
  const documentation = await open(path.resolve("output/dev/index.html"), title);
  const source = documentation.locator('.tc-tiddler-frame[data-tiddler-title="' + title + '"]');
  assert.doesNotMatch(await source.innerText(), /Review the old heading|Review custom code/);
  const payload = await source.getByRole("link", {name: title, exact: true}).first().evaluate(link => {
    const dataTransfer = new DataTransfer();
    link.dispatchEvent(new DragEvent("dragstart", {bubbles: true, cancelable: true, dataTransfer}));
    const data = dataTransfer.getData("text/vnd.tiddler");
    link.dispatchEvent(new DragEvent("dragend", {bubbles: true, dataTransfer}));
    return data;
  });
  assert.equal(JSON.parse(payload).title, title);
  await documentation.close();
  const buttons = site.locator('[data-tiddler-title="' + downloadTitle + '"] button.tc-btn-download');
  for (const [index, name] of ["empty", "complete"].entries()) {
    const pending = site.waitForEvent("download");
    await buttons.nth(index).click();
    const download = await pending;
    assert.equal(download.suggestedFilename(), "hypergsd-" + name + ".html");
    const copy = path.join(directory, download.suggestedFilename());
    await download.saveAs(copy);
    const lists = "$:/plugins/yan/hypergsd/ui/control-panel/lists";
    const edition = await open(copy, lists);
    const tabs = edition.locator('.tc-tiddler-frame[data-tiddler-title="' + lists + '"]');
    const expected = ["Project view", "Dashboards", "Fragments"];
    if (name === "complete") expected.unshift("Contact view", "Context view");
    for (const caption of expected) await tabs.getByRole("tab", {name: caption, exact: true}).first().click();
    await tabs.getByRole("tab", {name: "Project view", exact: true}).first().click();
    await tabs.locator('select option[value$="/Portion/Bottom"]').first().waitFor({state: "attached"});
    const dashboardCount = await edition.evaluate(() => $tw.wiki.getTiddlersWithTag("$:/tags/hypergsd/Settings/Lists/Dashboard").length);
    assert.equal(dashboardCount, name === "complete" ? 12 : 9);
    const fixture = path.join(directory, "fixture.html");
    await save(edition, fixture, fixtures);
    const page = await open(fixture, title);
    // Import just the documentation tiddler into an already running wiki, without an extra module or reload.
    await page.evaluate(payload => {
      const dataTransfer = new DataTransfer();
      dataTransfer.setData("text/vnd.tiddler", payload);
      const target = document.querySelector(".tc-story-river");
      for (const type of ["dragenter", "dragover", "drop"]) target.dispatchEvent(new DragEvent(type, {bubbles: true, cancelable: true, dataTransfer}));
    }, payload);
    const importFrame = page.locator('.tc-tiddler-frame[data-tiddler-title="$:/Import"]');
    await importFrame.getByRole("button", {name: "Import", exact: true}).first().click();
    await page.waitForFunction(title => $tw.wiki.tiddlerExists(title), title);
    const frame = page.locator('.tc-tiddler-frame[data-tiddler-title="' + title + '"]');
    const apply = frame.getByRole("button", {name: "Migrate HyperGSD settings"});
    await apply.waitFor();
    assert.equal(await page.evaluate(() => $tw.wiki.isShadowTiddler("$:/plugins/yan/hypergsd/modules/widgets/hgsd-upgrade.js")), false);
    const preview = frame.locator("details");
    await preview.locator("summary").click();
    assert.match(await preview.innerText(), /GSD drawer actions/);
    assert.doesNotMatch(await preview.innerText(), /example\/Drawers/);
    const exists = key => page.evaluate(key => $tw.wiki.tiddlerExists(key), key);
    assert.equal(await exists(journal), false);
    let message;
    page.once("dialog", dialog => { message = dialog.message(); return dialog.dismiss(); });
    await apply.click();
    assert.match(message, /backup/i);
    assert.equal(await exists(destination), false);
    assert.equal(await exists(journal), false);
    await page.evaluate(title => $tw.wiki.addTiddler({title, text: ""}), destination);
    page.once("dialog", dialog => dialog.accept());
    await apply.click();
    assert.equal(await page.evaluate(key => $tw.wiki.getTiddlerText(key), destination), "");
    assert.equal(await exists(journal), true);
    assert.equal(await page.evaluate(() => $tw.wiki.getTiddlerText("$:/language/hypergsd/Settings/Portions/Bottom/Caption")), "Lower band");
    await page.evaluate(title => $tw.wiki.deleteTiddler(title), destination);
    page.once("dialog", dialog => dialog.accept());
    await apply.click();
    assert.equal(await exists(destination), true);
    const saved = path.join(directory, "saved.html");
    await save(page, saved);
    await page.close();
    const reload = await open(saved, title);
    const result = await reload.evaluate(({original, destination}) => {
      const wiki = $tw.wiki;
      return [wiki.getTiddler(destination).fields["hgsd-group"], wiki.getTiddler(original).fields["hgsd-group"],
        wiki.getTiddler(destination).getFieldString("modified"), wiki.getTiddlerText("$:/language/hypergsd/Settings/Portions/Bottom/Caption"),
        wiki.getTiddler("$:/tags/hypergsd/Warnings/Completion").fields.list];
    }, {original, destination});
    assert.deepEqual(result, [group, group, fixtures[0].modified, "Lower band", ["B", "A"]]);
    const reopened = reload.locator('.tc-tiddler-frame[data-tiddler-title="' + title + '"]');
    assert.equal(await reopened.locator("details div").count(), 0);
    await reload.evaluate(key => $tw.wiki.deleteTiddler(key), destination);
    reload.once("dialog", dialog => dialog.accept());
    await reopened.getByRole("button", {name: "Migrate HyperGSD settings"}).click();
    assert.equal(await reload.evaluate(key => $tw.wiki.tiddlerExists(key), destination), false);
    const popup = reload.waitForEvent("popup");
    await reload.evaluate(() => $tw.rootWidget.dispatchEvent({type: "tm-open-window", param: "Example project"}));
    const project = await popup;
    await project.getByText("Example action", {exact: true}).first().waitFor({timeout: 6000});
    await project.close();
    await reload.close();
    await edition.close();
    console.log(name + ": single tiddler, cancel, collision, confirmation, apply, save, reload, repeat and project window passed");
  }
  assert.deepEqual(errors, []);
}

(async () => {
  const browser = await chromium.launch({headless: true, executablePath: chromium.executablePath()});
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "hypergsd-upgrade-"));
  try {
    await run(browser, directory);
  } finally {
    await browser.close();
    fs.rmSync(directory, {recursive: true, force: true});
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
