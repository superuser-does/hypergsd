"use strict";
const { boot, makeRender, findByClass, findByTag, textOf, t, finish } = require("./lib/harness");
const { $tw, wiki, doc } = boot();
const render = makeRender(wiki, doc, $tw);
const view = "$:/plugins/yan/hypergsd/ui/ViewTemplate/view-body";
const hideComplete = "$:/config/hypergsd/PanelTemplate/visibility/$:/plugins/yan/hypergsd/ui/panel/complete";
const host = "Host action";
const dependant = "Dependent action";
const action = { tags: ["$:/GSD/Action"], gsd_complete: "false", gsd_status: "next" };
wiki.addTiddlers([
  { ...action, title: host },
  { ...action, title: dependant, gsd_prerequisites: "[[Host action]]" },
]);

const { w, c } = render(view, { mode: "block", variables: { currentTiddler: host } });
const panel = () => findByClass(c, "hgsd-panel-fieldset")[0];
const panelCompletion = () => panel().attributes["data-hgsd-complete"];
const checked = title => findByTag(panel(), "input").some(node => node.attributes["data-tiddler"] === title && node.attributes.checked !== undefined);
const complete = (title, value) => {
  wiki.addTiddler(new $tw.Tiddler(wiki.getTiddler(title), { gsd_complete: value }));
  w.refresh({ [title]: { modified: true } });
};
const originalPanel = panel();

t("the panel reflects the viewed action's incomplete state", panelCompletion(), "false");
complete(dependant, "true");
t("the dependent checkbox is checked", checked(dependant), true);
for (const prerequisites of ["", undefined, "   ", "[[Host action extended]]", "[[Other action]] [[Host action]]"]) {
  wiki.addTiddler(new $tw.Tiddler(wiki.getTiddler(dependant), { gsd_prerequisites: prerequisites }));
  w.refresh({ [dependant]: { modified: true } });
  const visible = findByTag(panel(), "input").some(node => node.attributes["data-tiddler"] === dependant);
  t("dependant refresh for " + JSON.stringify(prerequisites), visible, prerequisites === "[[Other action]] [[Host action]]");
}
t("completing a dependent action does not mark this panel complete", panelCompletion(), "false");
complete(host, "true");
t("completing the viewed action updates the panel's completion attribute", panelCompletion(), "true");
t("completing the viewed action does not replace the panel", panel() === originalPanel, true);
const completionLabel = () => textOf(findByClass(panel(), "hgsd-slightly-large-text")[0]);
const setCompletionDate = date => {
  wiki.addTiddler(new $tw.Tiddler(wiki.getTiddler(host), { gsd_comp_date: date }));
  w.refresh({ [host]: { modified: true } });
};
t("missing date leaves only the completed label", completionLabel(), "Completed");
setCompletionDate("20260820120000000");
t("the relative date appears in parentheses", /^Completed \(.+\)$/.test(completionLabel()), true);
setCompletionDate("");
t("clearing the date removes the whole suffix", completionLabel(), "Completed");
wiki.addTiddler({ title: hideComplete, text: "hide" });
w.refresh({ [hideComplete]: { modified: true } });
t("hiding the Complete section does not change the panel's completion state", panelCompletion(), "true");
complete(host, "false");
t("reopening the viewed action resets the panel's completion attribute", panelCompletion(), "false");
t("reopening the viewed action does not replace the panel", panel() === originalPanel, true);
complete(host, undefined);
t("a missing completion field does not mark the panel complete", panelCompletion(), "");
finish("PANEL COMPLETION");
