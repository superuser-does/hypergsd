"use strict";

const {boot, makeRender, findByClass, textOf, resetFixtures, t, finish} = require("./lib/harness");
const {$tw, wiki, doc} = boot();
const render = makeRender(wiki, doc, $tw);
const plugin = "$:/plugins/yan/hypergsd";
const viewPrefix = "$:/config/hypergsd/Lists/views/";
const defaults = "$:/config/hypergsd/Lists/defaults/First";
const view = viewPrefix + "Host/First";
const descending = plugin + "/ui/sort-by/title-desc";
const ascending = plugin + "/ui/sort-by/title-asc";
const projectGroup = plugin + "/ui/group-by/project";
const record = "$:/keepstate/hypergsd/list-order/Host/inline/";
const targetTitles = ["Item A", "Item B", "Item C", "Item D"];

resetFixtures(wiki);
for (const project of ["Project A", "Project B"]) wiki.addTiddler({title: project, gsd_status: "active", tags: ["$:/GSD/Project"], gsd_complete: "false"});
for (const [index, title] of targetTitles.entries()) {
  wiki.addTiddler({title, gsd_project: index % 2 ? "Project B" : "Project A", tags: ["$:/GSD/Action"]});
}
const list = heading => '<$hgsd.list list-heading="' + heading + '" list-filter="[tag[$:/GSD/Action]]" sort-enabled="yes" group-enabled="yes" sort-default="title-asc"/>';
const fixtures = [["Host", "First"], ["Host", "First"], ["Host", "Second"], ["Other host", "First"]].map(([host, heading]) =>
  render(null, {text: list(heading), variables: {currentTiddler: host}}));
const rowTitles = fixture => findByClass(fixture.c, "gsd-list-item-title").map(textOf);
const grouped = fixture => findByClass(fixture.c, "hgsd-project-list").map(group => findByClass(group, "gsd-list-item-title").map(textOf));
const refresh = changes => fixtures.forEach(fixture => fixture.w.refresh(changes));
const prototype = $tw.modules.execute(plugin + "/modules/widgets/ordered-list.js")["hgsd-ordered-list"].prototype;
const getTiddlerList = prototype.getTiddlerList;
const recomputed = new Set();
let orderTitle;
prototype.getTiddlerList = function() {
  const viewTitle = this.getVariable("view-state-title");
  if (viewTitle === view) orderTitle = this.getVariable("manual-order-title");
  recomputed.add(viewTitle);
  return getTiddlerList.call(this);
};

wiki.addTiddler({title: view, "hgsd-sort": descending});
refresh({[view]: {modified: true}});
t("only the changed view's settings key recomputes", [...recomputed], [view]);
t("both copies of the changed view update", fixtures.map(rowTitles), [targetTitles.slice().reverse(), targetTitles.slice().reverse(), targetTitles, targetTitles]);
t("scope uses the existing inline order identity", orderTitle?.startsWith(record), true);

wiki.addTiddler({title: orderTitle, list: ["Item B", "Item A"]});
refresh({[orderTitle]: {modified: true}});
wiki.addTiddler({title: view, "hgsd-sort": ascending});
refresh({[view]: {modified: true}});
t("a sort switch changes only the unsaved tail", rowTitles(fixtures[0]), ["Item B", "Item A", "Item C", "Item D"]);
wiki.addTiddler({title: view, "hgsd-sort": descending, "hgsd-group": projectGroup});
refresh({[view]: {modified: true}});
t("grouping applies the saved order within each group", grouped(fixtures[0]), [["Item A", "Item C"], ["Item B", "Item D"]]);
t("the grouped copy sharing the settings key also updates", grouped(fixtures[1]), grouped(fixtures[0]));
wiki.deleteTiddler(view);
recomputed.clear();
refresh({[view]: {deleted: true}});
t("deletion refreshes only the views of that settings key", [...recomputed], [view]);
t("returning to flat retains manual order", rowTitles(fixtures[0]), ["Item B", "Item A", "Item C", "Item D"]);
t("sort and group switches never change the saved order record", wiki.getTiddlerList(orderTitle), ["Item B", "Item A"]);

recomputed.clear();
wiki.addTiddler({title: defaults, "hgsd-sort": descending});
refresh({[defaults]: {modified: true}});
t("a heading default reaches its lists across hosts but not another heading", [...recomputed], [view, viewPrefix + "Other host/First"]);
t("the shared default sorts the unsaved tail", rowTitles(fixtures[0]), ["Item B", "Item A", "Item D", "Item C"]);
t("the other host uses the same default without adopting the saved order", rowTitles(fixtures[3]), targetTitles.slice().reverse());

wiki.addTiddler({title: view, "hgsd-sort": ascending, "hgsd-group": "none"});
refresh({[view]: {modified: true}});
wiki.addTiddler({title: defaults, "hgsd-sort": descending, "hgsd-group": projectGroup});
refresh({[defaults]: {modified: true}});
t("a changed default does not replace explicit sort and group choices", [grouped(fixtures[0]), rowTitles(fixtures[0])], [[], ["Item B", "Item A", "Item C", "Item D"]]);
t("a changed group default reaches a host without an explicit group", grouped(fixtures[3]), [["Item C", "Item A"], ["Item D", "Item B"]]);

const hidden = "$:/config/hypergsd/SortBy/visibility/" + descending;
wiki.addTiddler({title: hidden, text: "hide"});
refresh({[hidden]: {modified: true}});
t("hiding a sort option still updates dependent hosts", grouped(fixtures[3]), [["Item A", "Item C"], ["Item B", "Item D"]]);

wiki.addTiddler({title: "Item E", tags: ["$:/GSD/Action"]});
wiki.addTiddler({title: view, "hgsd-group": projectGroup});
refresh({[view]: {modified: true}, "Item E": {modified: true}});
t("a real item change in the same batch still reaches the sibling list", rowTitles(fixtures[2]), [...targetTitles, "Item E"]);
t("both grouped views show the ungrouped row initially", fixtures.slice(0, 2).map(fixture => grouped(fixture).at(-1)), [["Item E"], ["Item E"]]);
recomputed.clear();
wiki.addTiddler({title: view, "hgsd-group": projectGroup, "hgsd-ungrouped": "no"});
refresh({[view]: {modified: true}});
t("include ungrouped refreshes only the views sharing that choice", [...recomputed], [view]);
t("both copies remove the ungrouped row", fixtures.slice(0, 2).map(fixture => rowTitles(fixture).includes("Item E")), [false, false]);

// A tag-list change can replace the members without changing the admission filter.
const selector = "Dashboard list selector";
const dashboardText = '<$transclude $variable="hgsd-dashboard-portions" tag-list={{Dashboard list selector}} visibility-base="$:/config/hypergsd/Test/"/>';
const dashboardMember = (title, tag) => wiki.addTiddler({title, tags: [tag], text: '<span class="test-member">' + title + '</span>'});
const dashboardMembers = tree => findByClass(tree.c, "test-member");
dashboardMember("Initial", "First list");
dashboardMember("Replacement", "Second list");
wiki.addTiddler({title: selector, text: "First list"});
wiki.addTiddler({title: "Unrelated note", text: "Original"});
const mounted = render(null, {text: dashboardText});
const firstMember = dashboardMembers(mounted)[0];
t("the first tag list renders", dashboardMembers(mounted).map(textOf), ["Initial"]);
wiki.setText("Unrelated note", "text", null, "Edited");
mounted.w.refresh({"Unrelated note": {modified: true}});
t("an unrelated edit preserves the mounted member", dashboardMembers(mounted)[0] === firstMember, true);
wiki.setText(selector, "text", null, "Second list");
mounted.w.refresh({[selector]: {modified: true}});
t("switching the tag list replaces the displayed member", dashboardMembers(mounted).map(textOf), ["Replacement"]);
dashboardMember("Added", "Second list");
mounted.w.refresh({Added: {modified: true}});
t("new membership reaches the same dashboard", dashboardMembers(mounted).map(textOf), ["Added", "Replacement"]);
wiki.deleteTiddler("Replacement");
mounted.w.refresh({Replacement: {deleted: true}});
t("removed members disappear", dashboardMembers(mounted).map(textOf), ["Added"]);
finish("SCOPED LIST VIEW REFRESH");
