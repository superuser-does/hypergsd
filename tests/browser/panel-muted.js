// Run with playwright-cli run-code --filename against a disposable wiki containing Open/Completed Action/Project.
async page => {
  page.setDefaultTimeout(5000);
  await page.setViewportSize({width: 1120, height: 850});
  let assertions = 0;
  async function opacity(title, expected) {
    await page.waitForFunction(({title, expected}) => {
      const frame = Array.from(document.querySelectorAll('.tc-tiddler-frame')).find(element => element.getAttribute('data-tiddler-title') === title);
      if (!frame) return false;
      const style = getComputedStyle(frame.querySelector('.hgsd-panel-fieldset'));
      return style.opacity === expected && style.filter === (expected === '0.76' ? 'grayscale(0.5)' : 'none');
    }, {title, expected});
    assertions++;
  }
  async function rest() {
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement.blur());
  }
  const requestedPalettes = ['Vanilla', 'Twilight', 'CupertinoDark', 'DesertSand', 'Nord', 'Blue', 'Dracula', 'FlexokiLight', 'GithubDark', 'Muted', 'SpartanDay'];
  const palettes = await page.evaluate(names => names.filter(name => $tw.wiki.getTiddler('$:/palettes/' + name)), requestedPalettes);
  const unavailablePalettes = requestedPalettes.filter(name => !palettes.includes(name));
  if (!palettes.length) throw new Error('No requested palettes are installed');
  for (const palette of palettes) {
    const previousBackground = await page.locator('.hgsd-panel-fieldset').first().evaluate(element => getComputedStyle(element).backgroundColor);
    const previousPalette = await page.evaluate(() => $tw.wiki.getTiddlerText('$:/palette'));
    await page.evaluate(palette => $tw.wiki.addTiddler({title: '$:/palette', text: '$:/palettes/' + palette}), palette);
    await page.waitForFunction(palette => $tw.wiki.getTiddlerText('$:/palette') === '$:/palettes/' + palette, palette);
    if (previousPalette !== '$:/palettes/' + palette) {
      await page.waitForFunction(previousBackground => getComputedStyle(document.querySelector('.hgsd-panel-fieldset')).backgroundColor !== previousBackground, previousBackground);
    }
    for (const kind of ['Action', 'Project']) {
      const title = 'Completed ' + kind;
      const panel = page.locator('[data-tiddler-title="' + title + '"] .hgsd-panel-fieldset');
      await rest();
      await opacity('Open ' + kind, '1');
      await opacity(title, '0.76');
      await panel.hover();
      await opacity(title, '0.76');
      await page.mouse.move(0, 0);
      await panel.locator('input[data-hgsd-action="complete"]').focus();
      await opacity(title, '0.76');
      await rest();
      await opacity(title, '0.76');
      await panel.locator('input[data-hgsd-action="complete"]').click();
      await rest();
      await opacity(title, '1');
      await panel.locator('input[data-hgsd-action="complete"]').click();
      await rest();
      await opacity(title, '0.76');
    }
  }
  const panel = page.locator('[data-tiddler-title="Completed Action"] .hgsd-panel-fieldset');
  await panel.getByRole('button', {name: 'change', exact: true}).click();
  await panel.getByRole('textbox', {name: 'type to change / leave blank to clear'}).waitFor();
  await page.mouse.move(0, 0);
  await opacity('Completed Action', '0.76');
  await panel.getByRole('button', {name: 'cancel', exact: true}).click();
  await page.evaluate(() => $tw.wiki.addTiddler({title: '$:/config/hypergsd/PanelTemplate/visibility/$:/plugins/yan/hypergsd/ui/panel/complete', text: 'hide'}));
  await page.waitForFunction(() => !document.querySelector('.hgsd-panel-fieldset input[data-hgsd-action="complete"]'));
  await rest();
  await opacity('Completed Action', '1');
  await opacity('Completed Project', '1');
  return {assertions, palettes, unavailablePalettes, projectPicker: 'opens while consistently muted', hiddenCompletion: 'unchanged'};
}
