// npm run build:site:dev && node tests/priority-members-browser.js
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.HGS_PLAYWRIGHT || 'playwright');

async function run(browser) {
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  await page.route(/^https?:/, route => route.abort());
  await page.goto(pathToFileURL('output/dev/index.html').href + '#Adding%20a%20priority%20level');
  const frame = title => page.locator(`.tc-tiddler-frame[data-tiddler-title="${title}"]`).first();
  const guide = frame('Adding a priority level').locator('.tc-tiddler-body');
  await guide.waitFor();
  const tags = await page.evaluate(() => $tw.wiki.getTiddler('Adding a priority level').fields.tags);
  assert.ok(tags.includes('Guides') && !tags.includes('HyperGSD API'));
  const fields = await guide.locator('tr').evaluateAll(rows => rows.slice(1).map(row =>
    Array.from(row.cells, cell => cell.innerText.trim()).slice(0, 2)));
  assert.equal(fields.length, 6);
  assert.equal(await guide.locator('.tc-tiddlylink-missing').count(), 0);
  const settings = '$:/plugins/yan/hypergsd-priorities/ui/control-panel/priorities';
  await page.evaluate(settings => {
    $tw.wiki.addTiddler({ title: 'Sample action', tags: ['$:/GSD/Action'], gsd_complete: 'false', gsd_status: 'next' });
    $tw.wiki.setText('$:/StoryList', 'list', null, ['Adding a priority level', 'Sample action', 'GSD/Dashboard', settings]);
  }, settings);
  const panel = frame('Sample action');
  const row = frame('GSD/Dashboard').locator('.gsd-list-item').filter({ has: page.getByRole('link', { name: 'Sample action', exact: true }) });
  const dropdown = row.locator('.hgsd-priority-select');
  await dropdown.waitFor();
  assert.equal(await dropdown.locator('option').count(), 4);
  const original = '$:/plugins/yan/hypergsd-priorities/priorities/C';
  await guide.getByRole('link', { name: 'Low', exact: true }).click();
  await frame(original).getByTitle('More actions').click();
  await page.getByTitle('Clone this tiddler').click();
  await page.locator('input.tc-titlebar').fill('My fourth priority');
  for (const [name, value] of fields) {
    await page.locator('tr').filter({ hasText: name + ':' }).locator('.tc-edit-fieldeditor').fill(value);
  }
  await page.getByTitle('Confirm changes to this tiddler').click();
  await frame('My fourth priority').waitFor();
  assert.equal(await page.evaluate(title => $tw.wiki.tiddlerExists(title), original), false);
  const option = panel.locator('.hgsd-priority-D label');
  await option.click();
  await page.waitForFunction(() => $tw.wiki.getTiddler('Sample action').fields.gsd_priority === 'D');
  await dropdown.locator('option[value="D"]:checked').waitFor({ state: 'attached' });
  assert.equal(await dropdown.inputValue(), 'D');
  assert.equal(await dropdown.locator('option:checked').innerText(), 'VL');
  assert.equal(await option.innerText(), 'Very low');
  assert.equal(await option.evaluate(n => getComputedStyle(n).backgroundColor), 'rgb(179, 197, 215)');
  await page.emulateMedia({ media: 'print' });
  assert.equal(await option.evaluate(n => getComputedStyle(n).borderTopColor), 'rgb(64, 89, 112)');
  await page.emulateMedia({ media: 'screen' });
  await dropdown.selectOption('C');
  await panel.locator('.hgsd-priority-C input:checked').waitFor({ state: 'attached' });
  await dropdown.selectOption('D');
  const inputs = frame(settings).locator('.hgsd-priority-config tbody tr').last().locator('input');
  assert.equal(await inputs.nth(3).inputValue(), 'Very low');
  await inputs.nth(3).fill('La');
  await option.getByText('La', { exact: true }).waitFor();
  assert.ok(await inputs.nth(3).evaluate(n => n === document.activeElement), 'editing a name retains focus');
  await page.keyboard.type('ter');
  await option.getByText('Later').waitFor();
  await inputs.nth(0).fill('#112233');
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.hgsd-priority-D label')).backgroundColor === 'rgb(17, 34, 51)');
  assert.equal(await page.evaluate(() => $tw.wiki.getTiddler('My fourth priority').fields.caption), 'Very low');
  await panel.locator('.hgsd-priority-clear').click();
  await page.waitForFunction(() => !('gsd_priority' in $tw.wiki.getTiddler('Sample action').fields));
  await page.evaluate(() => $tw.wiki.deleteTiddler('My fourth priority'));
  await option.waitFor({ state: 'detached' });
  assert.equal(await dropdown.locator('option').count(), 4);
  console.log('PASS clone from guide, live controls, colours, print, preferences, clear and removal');
}
chromium.launch().then(async browser => {
  try { await run(browser); } finally { await browser.close(); }
}).catch(error => { console.error(error); process.exitCode = 1; });
