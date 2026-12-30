"use strict";

const { boot, makeRender, findByTag, findByClass, textOf, resetFixtures, t, finish } = require("./lib/harness");
const { $tw, wiki, doc } = boot();
const render = makeRender(wiki, doc, $tw);
const sortBy = "$:/plugins/yan/hypergsd/ui/sort-by/";
const defaultOrder = sortBy + "default";
const titleAscending = sortBy + "title-asc";
const hint = "Use the order defined by the list filter. Usually alphabetical by title, unless the list specifies a different order.\n\nThe filter for this list is:\n";
const rows = node => findByClass(node, "gsd-list-item-title").map(textOf);
const select = node => findByTag(node, "select")[0];

resetFixtures(wiki);
wiki.addTiddlers([
  {title: "Sort A", tags: ["$:/GSD/Action"], gsd_complete: "false", modified: "20260102000000000"},
  {title: "Sort Z", tags: ["$:/GSD/Action"], gsd_complete: "false", modified: "20260101000000000"}
]);
const rawFilter = "[tag[$:/GSD/Action]gsd_complete<completion>]  +[!sort[title]]";
const state = "$:/config/hypergsd/Lists/views/GSD/Test/Sort test";
const { w, c } = render(undefined, {variables: {completion: "false"}, text:
  '<$hgsd.list list-heading="Sort test" sort-enabled="yes" list-filter="' + rawFilter + '" />'});
t("implicit default keeps the base filter order", rows(c), ["Sort Z", "Sort A"]);
t("Default order is selected and is the first direct option", [select(c).value, select(c).children[0].attributes.value], [defaultOrder, defaultOrder]);
t("Default order's label is localised", textOf(select(c).children[0]), "Default order");
t("native tooltip preserves the exact raw filter and blank line", select(c).attributes.title, hint + rawFilter);

wiki.addTiddler({title: state, "hgsd-sort": titleAscending});
w.refresh({[state]: {}});
t("saved Title A–Z overrides the base order on refresh", [select(c).value, rows(c)], [titleAscending, ["Sort A", "Sort Z"]]);
t("the default tooltip is absent with Title A–Z selected", select(c).attributes.title, undefined);

wiki.addTiddler({title: state, "hgsd-sort": defaultOrder});
w.refresh({[state]: {}});
t("saved Default order restores the base order and tooltip", [select(c).value, rows(c), select(c).attributes.title], [defaultOrder, ["Sort Z", "Sort A"], hint + rawFilter]);

const priorityGroup = findByTag(select(c), "optgroup").find(group => group.attributes.label === "Priority");
t("single-option Priority group remains an optgroup", findByTag(priorityGroup, "option").map(textOf), ["Priority"]);

resetFixtures(wiki);
const project = "Sort project";
wiki.addTiddler({title: project, tags: ["$:/GSD/Project"], gsd_complete: "false"});
for (const [title, status, complete, date] of [
  ["Next action", "next", "false"], ["Waiting action", "waiting", "false"], ["Future action", "future", "false"],
  ["A older action", "next", "true", "20260101000000000"], ["Z newer action", "next", "true", "20260102000000000"],
  ["$:/GSD/Archived action", "next", "true", "20260103000000000"]
]) {
  wiki.addTiddler({title, tags: ["$:/GSD/Action"], gsd_project: project, gsd_status: status, gsd_complete: complete, gsd_comp_date: date || ""});
}
for (const [title, status, complete] of [
  ["A completed project", "active", "true"], ["B future project", "future", "false"], ["Z active project", "active", "false"]
]) {
  wiki.addTiddler({title, tags: ["$:/GSD/Project"], gsd_project: project, gsd_status: status, gsd_complete: complete});
}
const projectView = render("$:/plugins/yan/hypergsd/ui/ViewTemplate/view-body-project", {variables: {currentTiddler: project}});
t("only the four open project lists offer sorting before completed actions are disclosed",
  findByClass(projectView.c, "hgsd-group-strip").map(strip => select(strip)?.value), Array(4).fill(defaultOrder));
const disclosure = "$:/state/hypergsd/show-completed/" + project;
wiki.addTiddler({title: disclosure, text: "show"});
projectView.w.refresh({[disclosure]: {}});
const projectLists = findByClass(projectView.c, "tw-menu-list-item").filter(list => findByClass(list, "hgsd-group-strip").length === 1);
const sortStrips = findByClass(projectView.c, "hgsd-group-strip");
t("all five project lists offer Sort by and no grouping radios", sortStrips.map(strip => [select(strip)?.value, findByClass(strip, "hgsd-group-option").length]), Array(5).fill([defaultOrder, 0]));
t("project lists retain status, completion, archive exclusion and subproject order",
  projectLists.map(rows).sort((left, right) => left[0].localeCompare(right[0])),
  [["Future action"], ["Next action"], ["Waiting action"], ["Z active project", "B future project", "A completed project"], ["Z newer action", "A older action"]]);
const completedSort = "$:/config/hypergsd/Lists/views/" + project + "/" + wiki.getTiddlerText("$:/language/hypergsd/Lists/CompletedActions");
wiki.addTiddler({title: completedSort, "hgsd-sort": titleAscending});
projectView.w.refresh({[completedSort]: {}});
t("changing the completed-actions sort refreshes through the project view", rows(projectView.c).filter(title => /older|newer/.test(title)), ["A older action", "Z newer action"]);

finish("SORT BY");
