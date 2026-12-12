// Dashboard render and incremental refresh with populated lists and both completed disclosures open.
const assert = require("node:assert/strict");
const { performance } = require("node:perf_hooks");
const { boot, makeRender, findByClass, textOf } = require("./lib/harness");
const { wiki, doc, $tw } = boot();
const render = makeRender(wiki, doc, $tw);
const dashboard = "GSD/Dashboard";
const perList = 50;
const dueTicklers = 25;
const groups = [
  ["project", "active", "false"], ["project", "future", "false"], ["project", "active", "true"],
  ["action", "next", "false"], ["action", "waiting", "false"], ["action", "future", "false"],
  ["action", "next", "true"]
];
const past = "20000101000000000";
for (const [type, status, complete] of groups) {
  const tag = type === "project" ? "$:/GSD/Project" : "$:/GSD/Action";
  for (let index = 0; index < perList; index++) {
    const fields = { title: `Bench ${type} ${status} ${complete} ${index}`, tags: [tag], gsd_status: status, gsd_complete: complete };
    if (type === "action") fields.gsd_project = `Bench project active false ${index % 10}`;
    if (complete === "true") fields.gsd_comp_date = past;
    wiki.addTiddler(fields);
  }
}
for (let index = 0; index < dueTicklers; index++) {
  wiki.addTiddler({ title: `Bench tickler ${index}`, tags: ["$:/GSD/Action"], gsd_status: "future", gsd_complete: "false", gsd_tickler_date: past });
}
for (const type of ["actions", "projects"]) {
  wiki.addTiddler({ title: `$:/state/hypergsd/show-completed/${type}@${dashboard}`, text: "show" });
}

const item = "Bench action next false 0";
const before = wiki.getTiddler(item);
const after = new $tw.Tiddler(before, { gsd_status: "waiting" });
const rowTitles = root => findByClass(root, "gsd-list-item-title");
const listsWithItem = root => findByClass(root, "tw-menu-list-item")
  .filter(list => rowTitles(list).some(row => textOf(row) === item))
  .map(list => textOf(findByClass(list, "gsd-list-heading")[0]));
const renderTimes = [], refreshTimes = [];
for (let iteration = 0; iteration < 26; iteration++) {
  const start = performance.now();
  const { w, c } = render(dashboard, { variables: { currentTiddler: dashboard } });
  const renderElapsed = performance.now() - start;
  if (!iteration) {
    assert.equal(findByClass(c, "gsd-list-heading").length, 8);
    assert.equal(rowTitles(c).length, perList * groups.length + dueTicklers * 2);
    assert.match(listsWithItem(c).join(","), /^Next actions/);
    assert.equal(listsWithItem(c).length, 1);
  }
  wiki.addTiddler(after);
  const refreshStart = performance.now();
  w.refresh({ [item]: { modified: true } });
  const refreshElapsed = performance.now() - refreshStart;
  if (!iteration) {
    assert.match(listsWithItem(c).join(","), /^Waiting actions/);
    assert.equal(listsWithItem(c).length, 1);
  }
  wiki.addTiddler(before);
  if (iteration >= 5) {
    renderTimes.push(renderElapsed);
    refreshTimes.push(refreshElapsed);
  }
}
const median = times => times.slice().sort((left, right) => left - right)[Math.floor(times.length / 2)].toFixed(3);
console.log(`Seeded GSD/Dashboard: ${perList * groups.length + dueTicklers} items, ${perList * groups.length + dueTicklers * 2} displayed rows, ${renderTimes.length} measured iterations`);
console.log(`  construct + render: median ${median(renderTimes)} ms`);
console.log(`  refresh (next → waiting): median ${median(refreshTimes)} ms`);
