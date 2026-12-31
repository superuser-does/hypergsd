"use strict";

const path = require("node:path");
const {boot, makeRender, textOf, t, finish} = require("./lib/harness");
const {wiki, doc, $tw} = boot();
const render = makeRender(wiki, doc, $tw);
const title = "Migrating from HyperGSD 0.15.0";
const source = path.resolve(__dirname, "../editions/site/tiddlers/versions", title + ".tid");
wiki.addTiddlers($tw.loadTiddlersFromPath(source)[0].tiddlers);
const config = "$:/config/hypergsd/", tags = "$:/tags/hypergsd/";
const add = fields => wiki.addTiddler(new $tw.Tiddler(fields));
const fields = key => wiki.getTiddler(key)?.fields;
const real = key => wiki.tiddlerExists(key);
const language = "$:/language/hypergsd/";
const copies = [
  [language + "Lists/SortBy/modified", language + "Lists/SortBy/modified-desc"],
  [config + "panel-layout", config + "section-layout"],
  [config + "new-action-navigate", config + "creation/navigate-after/action"],
  [config + "new-project-navigate", config + "creation/navigate-after/project"],
  [config + "inherit-tags", config + "creation/inherit-informal-tags"],
  [config + "realm-selection", config + "filters/realms"],
  [config + "contact-filter/selection", config + "filters/contacts"],
  [config + "dashboard-future-project-items", config + "filters/items-under-non-active-projects"],
  [config + "Contexts/show-contexts", config + "contexts/visibility/row-links"],
  [config + "print-blank-fields", config + "print/visibility/blank-fields"],
  [config + "realm-warning", config + "realms/visibility/out-of-scope-warning"],
  [config + "cleanup-age-in-days", config + "cleanup/minimum-days-since-completion"],
  [config + "cleanup-archived-items", config + "cleanup/include-archived-items"],
  [config + "cleanup-uncompleted-project-actions", config + "cleanup/include-completed-actions-under-open-projects"],
  ["$:/config/hypergsdPanel/visibility/Some/Member title", config + "PanelTemplate/visibility/Some/Member title"],
  ["$:/config/hypergsdPanel/folded/Some/Member title", config + "PanelTemplate/visibility-when-folded/Some/Member title"],
  ["$:/config/hypergsdModal/visibility/Some/Member title", config + "ModalTemplate/visibility/Some/Member title"],
  [config + "GroupBy/hidden/Some/Member title", config + "GroupBy/visibility/Some/Member title"],
  [config + "SortBy/hidden/Some/Member title", config + "SortBy/visibility/Some/Member title"],
  [config + "Placement/Some/Member title", config + "ViewPlacement/Some/Member title"],
  [config + "list-default/Some/Member title", config + "Lists/defaults/Some/Member title"],
  [config + "list-view/Some/Member title", config + "Lists/views/Some/Member title"],
  [config + "Fragment/type-hide/Some/Member title", config + "Fragments/visibility-by-type/Some/Member title"],
  [config + "Fragment/Row/Prefix/visibility/Member/more", config + "Fragments/Row/Prefix/visibility/Member/more"],
  [config + "Ticklers/Shift/visibility/Some/Member title", config + "Ticklers/Shifts/Panel/visibility/Some/Member title"],
  [config + "Ticklers/Alert/visibility/Some/Member title", config + "Ticklers/Shifts/Alert/visibility/Some/Member title"],
  [language + "Settings/PanelModal/PortionTop", language + "Settings/Portions/Top/Caption"],
  [language + "Settings/PanelModal/PortionFull", language + "Settings/Portions/Bottom/Caption"],
  [language + "Settings/Pages/Contexts/Caption", language + "Settings/ContextView/Caption"],
  [language + "Settings/PanelModal/Portion/Hint", language + "Settings/Portions/Hint"]
];
const expected = copies.map(([from, to]) => {
  const record = {title: from, text: "", custom: from, list: ["Two members", "One"], "list-before": "", modified: "20220501000000000"};
  add(record);
  return {...record, title: to};
});
const saved = config + "list-view/Host/Next/actions";
const next = config + "Lists/views/Host/Next/actions";
const option = "$:/plugins/yan/hypergsd/ui/sort-by/modified-desc";
add({title: saved, "hgsd-sort": option, "hgsd-group": "none", "hgsd-ungrouped": "yes", list: []});
add({title: config + "GroupBy/hidden/", text: "hide"});
add({title: config + "Placement/My key", text: "bottom"});
add({title: config + "ViewPlacement/My key", text: ""});
add({title: config + "Placement/Draft", text: "bottom"});
add({title: "Draft of placement", "draft.of": config + "Placement/Draft"});
add({title: config + "Placement/Other", text: "top"});
add({title: "Draft of destination", "draft.of": config + "ViewPlacement/Other"});
add({title: tags + "Complete/Warning", list: [], "list-after": ""});
add({title: tags + "Fragment/Row/Suffix", list: ["Second", "First"], "list-before": tags + "Fragment/Row/Prefix"});
add({title: tags + "Fragment/Empty place", list: []});
add({title: "Control", tags: [tags + "Strip", "Other"], "hgsd-strip-host": "My list", text: "My code"});
add({title: "My view", tags: [tags + "Settings/List", tags + "Settings/Lists/Dashboard"]});
add({title: "Position", tags: [tags + "ViewPlacement"], "hgsd-config": "Key", "hgsd-default": "top"});
add({title: "Shift", tags: [tags + "Ticklers/Shift", tags + "Ticklers/Alert"], days: "3", caption: "Three days", tooltip: "Hint"});
add({title: "Group", tags: [tags + "GroupBy"], "hgsd-group-key": "custom", "hgsd-synthetic-keys": "no", "hgsd-label-filter": "[get[caption]]"});
add({title: option, tags: [tags + "SortBy"], "hgsd-sort-key": "modified"});
add({title: "Custom sort", tags: [tags + "SortBy"], "hgsd-sort-key": "modified"});
add({title: "Unknown mode", tags: [tags + "GroupBy"], "hgsd-synthetic-keys": "maybe"});
add({title: "Conflicting", tags: [tags + "ViewPlacement"], "hgsd-default": "bottom", "hgsd-placement-default": "top"});
add({title: "Bottom", tags: [tags + "ProjectView", tags + "ProjectView/Portion/Full", tags + "Lists/Action", tags + "Lists/Action/Portion/2", "Other/Portion/Full"]});
add({title: "Custom type", tags: [tags + "Type"]});
add({title: "Warnings", tags: [tags + "Convert/Warning", tags + "Complete/Warning"]});
add({title: "Prefix", tags: [tags + "Fragment/Row/Prefix"], "list-after": ""});
const untouched = [
  {title: "Orphan", tags: [tags + "Lists/Action/Portion/Full"]},
  {title: "Conflicting positions", tags: [tags + "ProjectView", tags + "ProjectView/Portion/Full", tags + "ProjectView/Portion/2"]},
  {title: "Conflicting control", tags: [tags + "Strip"], "hgsd-strip-host": "Title", "hgsd-host-list-heading": "Other"},
  {title: "Conflicting shift", tags: [tags + "Ticklers/Shift"], days: "3", caption: "Three", label: "Other"},
  {title: "Invalid shift", tags: [tags + "Ticklers/Alert"], days: "unknown"},
  {title: "Local translation", tags: [tags + "PanelTemplate", tags + "PanelTemplate/Portion/4"], text: "My custom call"},
  {title: "Duplicate dimension", tags: [tags + "GroupBy"], "hgsd-group-key": "project"},
  {title: "Item with extra tags", tags: ["$:/GSD/Action", tags + "Strip"], "hgsd-strip-host": "Unrelated"},
  {title: "$:/example/Drawers/GSD", text: "[tag[$:/tags/hypergsd/Strip]]"},
  {title: "Custom code", "module-type": "library", text: "const path = '$:/config/hypergsd/realm-selection';"},
  {title: "$:/plugins/yan/hypergsd-contacts/ui/attributes/contact", tags: [tags + "ModalTemplate", tags + "ModalTemplate/Portion/2", tags + "PanelTemplate", tags + "PanelTemplate/Portion/3"], text: "{{$:/config/hypergsd/print-blank-fields}}"},
  {title: "$:/plugins/yan/hypergsd-ticklers/ui/attributes/tickler", tags: [tags + "PanelTemplate", tags + "PanelTemplate/Portion/7"], text: "[tag[$:/tags/hypergsd/Ticklers/Shift]]"},
  {title: "An action", tags: ["$:/GSD/Action"], gsd_status: "next", "hgsd-group": "custom"},
  {title: "Draft member", "draft.of": "Member being edited", tags: [tags + "Strip"]},
  {title: "Member being edited", tags: [tags + "Strip"]},
  {title: "$:/state/hypergsd/effective-realm", text: "realm"}
];
untouched.forEach(add);
const before = untouched.map(record => fields(record.title));
function page() {
  const {c, w} = render(title, {mode: "block", variables: {currentTiddler: title}});
  let button;
  (function find(widget) {
    if (widget.parseTreeNode.type === "button" && widget.actions) button = widget;
    (widget.children || []).forEach(find);
  })(w);
  return {text: textOf(c), button};
}
function migrate(confirm) {
  const {button} = page();
  if (!button) throw new Error("Missing standalone wikitext migration button");
  button.invokeActionString(button.actions, button, {event: {view: {confirm: () => confirm}}});
}
const preview = page().text;
t("no code scan or change to unrelated records", untouched.filter(record => preview.includes(record.title)).map(record => record.title), []);
t("no JavaScript migration widget", fields(title).text.includes("<$hgsd-upgrade"), false);
t("no preview writes", real(next), false);
migrate(false);
t("cancel makes no changes", real(next), false);
migrate(true);
for (const record of expected) {
  const sorted = tiddler => tiddler && Object.entries(tiddler.getFieldStrings()).sort();
  t(record.custom, sorted(wiki.getTiddler(record.title)), sorted(new $tw.Tiddler(record)));
}
t("empty existing setting wins", fields(config + "ViewPlacement/My key").text, "");
t("source and destination drafts skipped", [real(config + "ViewPlacement/Draft"), real(config + "ViewPlacement/Other")], [false, false]);
t("full preference values", [fields(next)["hgsd-sort"], fields(next)["hgsd-group"], fields(next)["hgsd-ungrouped"], fields(next).list], [option, "none", "yes", []]);
t("old source retained", real(saved), true);
t("no automatic stamps", [fields(next).created, fields(next).modified, fields(next).timestamp], [undefined, undefined, undefined]);
t("empty suffix", fields(config + "GroupBy/visibility/").text, "hide");
t("no duplicate type placement", real(config + "Fragments/type-hide/Some/Member title"), false);
t("completion membership", fields(tags + "Warnings/Completion").list, []);
t("empty placement preserved", fields(tags + "Fragments/Empty place").list, []);
t("order and pin", [fields(tags + "Fragments/Row/Suffix").list, fields(tags + "Fragments/Row/Suffix")["list-before"]], [["Second", "First"], tags + "Fragments/Row/Prefix"]);
t("list control", [fields("Control").tags, fields("Control")["hgsd-host-list-heading"], fields("Control").text], [[tags + "ListControls", "Other"], "My list", "My code"]);
t("nested settings", fields("My view").tags, [tags + "Settings/Lists", tags + "Settings/Lists/Dashboard"]);
t("placement fields", [fields("Position")["hgsd-placement-key"], fields("Position")["hgsd-placement-default"]], ["Key", "top"]);
t("shifts", [fields("Shift").tags, fields("Shift")["hgsd-shift-days"], fields("Shift").tooltip], [[tags + "Ticklers/Shifts/Panel", tags + "Ticklers/Shifts/Alert"], "3", "Hint"]);
t("group fields", [fields("Group")["hgsd-organisation-key"], fields("Group")["hgsd-group-heading-mode"], fields("Group")["hgsd-group-label-filter"]], ["custom", "link", "[get[caption]]"]);
t("only built-in modified changes", [fields(option)["hgsd-organisation-key"], fields("Custom sort")["hgsd-organisation-key"]], ["modified-desc", "modified"]);
t("unknown mode not guessed", fields("Unknown mode")["hgsd-group-heading-mode"], undefined);
t("destination field wins", fields("Conflicting")["hgsd-placement-default"], "top");
t("position scoped to membership", fields("Bottom").tags, [tags + "ProjectView", tags + "ProjectView/Portion/Bottom", tags + "Lists/Action", tags + "Lists/Action/Portion/2", "Other/Portion/Full"]);
t("types", fields("Custom type").tags, [tags + "Types"]);
t("warnings", fields("Warnings").tags, [tags + "Warnings/Conversion", tags + "Warnings/Completion"]);
t("fragment", fields("Prefix").tags, [tags + "Fragments/Row/Prefix"]);
t("no unrelated edits", untouched.map(record => fields(record.title)), before);
wiki.deleteTiddler(next);
const write = wiki.addTiddler;
let writes = 0;
wiki.addTiddler = function(record) { writes++; return write.call(this, record); };
migrate(true);
wiki.addTiddler = write;
t("no repeat writes", writes, 0);
t("reset stays reset", real(next), false);
finish("Wikitext upgrade from 0.15.0");
