"use strict";

const { boot, makeRender, textOf, findByTag, findByClass, t, finish } = require("./lib/harness");
const { $tw, wiki, doc } = boot();
const page = "GSD/References";
const selection = "$:/config/hypergsd/reference-project-filter/selection";
const contactSelection = "$:/config/hypergsd/filters/contacts";
const popup = "$:/state/popup/pick-reference-project-filter-" + page;
const pick = "$:/temp/hypergsd/reference-project-filter/pick";
const viewState = "$:/config/hypergsd/Lists/views/" + page + "/References";
const projects = ["ZZ First project", "ZZ Second project", "ZZ Other project"];
projects.forEach(title => wiki.addTiddler({ title, tags: ["$:/GSD/Project"], gsd_complete: "false" }));
wiki.addTiddler({ title: "ZZ Other contact", tags: ["$:/GSD/Contact"] });
wiki.addTiddler({ title: contactSelection, list: "[[ZZ Other contact]]" });
const references = ["ZZ Reference first", "ZZ Reference second", "ZZ Reference other", "ZZ Reference unassigned"];
references.forEach((title, index) => wiki.addTiddler({ title, tags: ["$:/GSD/Reference"], gsd_project: projects[index] || "" }));

const { w, c } = makeRender(wiki, doc, $tw)(page, { variables: { currentTiddler: page } });
const refresh = (...titles) => w.refresh(Object.fromEntries(titles.map(title => [title, {}])));
const rows = () => findByClass(c, "gsd-list-item-title").map(textOf).filter(title => references.includes(title)).sort();
function findWidget(predicate, widget = w) {
  if (predicate(widget)) return widget;
  for (const child of widget.children || []) {
    const found = findWidget(predicate, child);
    if (found) return found;
  }
}
const findResults = () => require("./lib/picker").results(w);
const openPicker = () => {
  wiki.addTiddler({ title: popup, text: "(0,0,0,0)" });
  refresh(popup);
  return findResults();
};
const choose = (select, title) => {
  if (select) {
    require("./lib/picker").pick(select, title);
    refresh(selection, popup, pick);
  }
};

const filterLabels = findByTag(findByClass(c, "hgsd-pick-filter")[0], "label");
t("project input is named independently of Add", filterLabels.map(textOf), ["Filter by project:"]);
const strip = textOf(findByClass(c, "hgsd-group-strip")[0]);
t("project filter renders alongside sort and grouping", ["Filter by project:", "Sort by", "Group by"].every(label => strip.includes(label)), true);
t("no project selection includes unassigned references", rows(), [...references].sort());
wiki.addTiddler({ title: pick, "hgsd-pick": "ZZ Other contact" });
refresh(pick);
require("./lib/picker").accept(findWidget(widget => widget.parseTreeNode.tag === "$keyboard" && widget.getVariable("tiddler") === pick));
t("typing a contact cannot set the project filter", wiki.getTiddlerList(selection), []);
t("rejected project query stays editable", wiki.getTiddler(pick).fields["hgsd-pick"], "ZZ Other contact");
wiki.deleteTiddler(selection);
refresh(selection, pick);
openPicker();
wiki.addTiddler({ title: pick, "hgsd-pick": "Other" });
refresh(pick);
const select = findResults();
t("live picker search offers only projects", select.map(button => button.getAttribute("data-pick")).filter(text => text.startsWith("ZZ ")), [projects[2]]);
wiki.deleteTiddler(pick);
refresh(pick);
choose(findResults(), projects[0]);
t("choosing a project immediately narrows references", rows(), [references[0]]);
choose(openPicker(), projects[1]);
t("multiple projects match either single-valued field", rows(), references.slice(0, 2));
t("project selection does not affect contacts", wiki.getTiddlerList(contactSelection), ["ZZ Other contact"]);

wiki.addTiddler({ title: viewState, "hgsd-group": "$:/plugins/yan/hypergsd/ui/group-by/project" });
refresh(viewState);
t("grouping sees only matching projects", findByClass(c, "hgsd-group-title").map(textOf), projects.slice(0, 2));
for (const project of projects.slice(0, 2)) {
  const remove = findWidget(widget => widget.parseTreeNode.tag === "$button" && widget.domNodes?.[0]?.attributes.title === "Remove project " + project + " from search");
  t("remove control for " + project, !!remove, true);
  if (remove) remove.invokeActions(remove, { type: "click" });
  refresh(selection);
  if (project === projects[0]) t("removing one project keeps the other filter", rows(), [references[1]]);
}
t("removing the last project restores every reference", rows(), [...references].sort());
finish("REFERENCE FILTER");
