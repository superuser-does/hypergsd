const { boot, makeRender, t, finish } = require("./lib/harness");
const { $tw, wiki, doc } = boot();
const render = makeRender(wiki, doc, $tw);
const preference = "$:/config/hypergsd/completion/always-date";
function invoke(text) {
  const tree = render(null, {text}).w;
  tree.invokeActions(tree, {type: "click"});
}
for (const [disabled, override, dated] of [["yes", null, false], ["yes", "yes", true], ["yes", "no", false], ["no", "no", true], ["no", "yes", true]]) {
  wiki.addTiddler({title: "$:/config/TimestampDisable", text: disabled});
  if (override) wiki.addTiddler({title: preference, text: override});
  const label = `disabled=${disabled}, override=${override}`;
  wiki.addTiddler({title: "Task", gsd_complete: "false"});
  wiki.addTiddler({title: "Plan"});
  invoke('<<hgsd-do-complete Task>>');
  invoke('<<hgsd-seed-core-fields Plan project active true>>');
  for (const title of ["Task", "Plan"]) {
    const fields = wiki.getTiddler(title).fields;
    t(`${label}: ${title} complete`, fields.gsd_complete, "true");
    t(`${label}: ${title} dated`, /^\d{17}$/.test(fields.gsd_comp_date || ""), dated);
  }
  wiki.addTiddler({title: preference, text: "no"});
  invoke('<<hgsd-do-complete Task>>');
  t(`${label}: reopened date cleared`, wiki.getTiddler("Task").fields.gsd_comp_date, "");
}
finish("completion-date");
