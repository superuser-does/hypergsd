"use strict";

const {boot, makeRender, findByClass, findByTag, textOf, resetFixtures, t, finish} = require("./lib/harness");
const {$tw, wiki, doc} = boot();
const render = makeRender(wiki, doc, $tw);
const prefix = "$:/keepstate/hypergsd/list-order/";
const member = "$:/plugins/yan/hypergsd/ui/lists/next-action-list";
const record = prefix + "GSD/Dashboard/" + member;
const view = "$:/config/hypergsd/Lists/views/GSD/Dashboard/Next actions";
const rows = container => findByClass(container, "gsd-list-item-title").map(textOf);
const changed = title => ({[title]: {modified: wiki.tiddlerExists(title), deleted: !wiki.tiddlerExists(title)}});

resetFixtures(wiki);
for (const title of ["Order Alpha", "Order Bravo", "Order Charlie"]) {
  wiki.addTiddler({title, tags: ["$:/GSD/Action"], gsd_complete: "false", gsd_status: "next"});
}
wiki.addTiddler({title: view, "hgsd-group": "none"});
const dashboard = render("GSD/Dashboard", {variables: {currentTiddler: "GSD/Dashboard"}});
t("opening a list shows automatic order", rows(dashboard.c), ["Order Alpha", "Order Bravo", "Order Charlie"]);
t("opening does not create an order record", wiki.tiddlerExists(record), false);
wiki.addTiddler({title: record, list: "[[Order Charlie]] [[Hidden row]] [[Order Alpha]]"});
dashboard.w.refresh(changed(record));
t("saved rows come first and absent rows are not displayed", rows(dashboard.c), ["Order Charlie", "Order Alpha", "Order Bravo"]);
const actions = render("GSD/Action dashboard", {variables: {currentTiddler: "GSD/Action dashboard"}});
t("the same member on another host does not inherit the order", rows(actions.c).filter(title => title.startsWith("Order ")), ["Order Alpha", "Order Bravo", "Order Charlie"]);
const reset = findByTag(dashboard.c, "button").find(node => node.attributes.title === "reset to automatic sort");
t("a saved order exposes reset", Boolean(reset), true);
if (reset) {
  let resetWidget;
  (function walk(widget) {
    if (widget.domNodes.includes(reset)) resetWidget = widget;
    if (!resetWidget) widget.children.forEach(walk);
  })(dashboard.w);
  resetWidget.invokeActions(resetWidget, {type: "click"});
  dashboard.w.refresh(changed(record));
  t("reset deletes only the order record", [wiki.tiddlerExists(record), wiki.getTiddler(view).fields["hgsd-group"]], [false, "none"]);
  t("reset reapplies automatic order immediately", rows(dashboard.c), ["Order Alpha", "Order Bravo", "Order Charlie"]);
}
const move = $tw.modules.titles["$:/plugins/yan/hypergsd/modules/manual-list-order.js"] &&
  $tw.modules.execute("$:/plugins/yan/hypergsd/modules/manual-list-order.js").move;
t("the order model provides a move operation", typeof move, "function");
if (move) {
  const moveRecord = prefix + "GSD/Test/" + member;
  const automatic = ["Order Charlie", "Other group", "Order Bravo", "Order Alpha"];
  const group = ["Order Charlie", "Order Bravo", "Order Alpha"];
  t("dropping before the next row is a no-op", move(wiki, moveRecord, automatic, group, "Order Charlie", "Order Bravo"), false);
  t("first no-op leaves no record", wiki.tiddlerExists(moveRecord), false);
  t("the first changed grouped move seeds from the effective sort", move(wiki, moveRecord, automatic, group, "Order Charlie", null), true);
  t("grouped moves keep other groups' positions", wiki.getTiddlerList(moveRecord), ["Order Bravo", "Other group", "Order Alpha", "Order Charlie"]);
  wiki.addTiddler({title: moveRecord, list: "[[Order Bravo]] [[Hidden row]] [[Other group]] [[Order Alpha]] [[Order Charlie]]"});
  t("a subsequent move commits", move(wiki, moveRecord, automatic, ["Order Bravo", "Order Alpha", "Order Charlie"], "Order Charlie", "Order Bravo"), true);
  t("hidden rows retain their positions", wiki.getTiddlerList(moveRecord), ["Order Charlie", "Hidden row", "Other group", "Order Bravo", "Order Alpha"]);
  t("a removed source cannot commit", move(wiki, moveRecord, automatic.slice(1), group, "Order Charlie", null), false);
  wiki.renameTiddler("Order Charlie", "Order renamed");
  t("core rename relinks the native list field", wiki.getTiddlerList(moveRecord)[0], "Order renamed");
}
finish("MANUAL LIST ORDER");
