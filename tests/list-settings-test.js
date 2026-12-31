"use strict";
const { boot, makeRender, findByClass, findByTag, textOf, t, finish } = require("./lib/harness");
const { $tw, wiki, doc } = boot();
const render = makeRender(wiki, doc, $tw);
const main = "$:/plugins/yan/hypergsd/";
const references = "$:/plugins/yan/hypergsd-references/";
const referenceSettings = references + "ui/control-panel/dashboards/references-dashboard-list";
const referenceMember = references + "ui/lists/references-list";
const referenceDashboard = "GSD/References";
const priority = "$:/plugins/yan/hypergsd-priorities/ui/";
const testTag = "$:/tags/hypergsd/Lists/Test parity";
const testHost = "Settings test dashboard";
const testMember = "Settings test member";
const testDefault = "$:/config/hypergsd/Lists/defaults/Test actions";
const testView = "$:/config/hypergsd/Lists/views/" + testHost + "/Test actions";
const testFilter = "[gsd_complete[false]]";
const settingsMarkup = '<$transclude $variable="hgsd-visibility-list" tag-list="' + testTag + '" visibility-base="$:/config/hypergsd/test-visibility/" item-template="' + main + 'ui/components/list-item-template"/>';
const dashboardMarkup = '<$transclude $variable="hgsd-dashboard-portions" tag-list="' + testTag + '" visibility-base="$:/config/hypergsd/test-visibility/"/>';

function findWidgets(widget, predicate) {
  return (predicate(widget) ? [widget] : []).concat((widget.children || []).flatMap(child => findWidgets(child, predicate)));
}
function select(tree, field, member) {
  return findWidgets(tree.w, widget => widget.getAttribute("field") === field &&
    widget.domNodes?.[0]?.tag === "select" && (!member || widget.getVariable("currentTiddler") === member))[0];
}
function values(widget) {
  function collect(node) {
    return node.tag === "option" ? [node.attributes.value] : (node.children || []).flatMap(collect);
  }
  return widget ? collect(widget.domNodes[0]) : [];
}
function liveGroups(tree) {
  return findWidgets(tree.w, widget => widget.getAttribute("class") === "hgsd-group-option")
    .map(widget => widget.getAttribute("value"));
}
function parity(name, settings, dashboard, member) {
  for (const [family, live] of [["sort", values(select(dashboard, "hgsd-sort"))], ["group", liveGroups(dashboard)]]) {
    const defaults = values(select(settings, "hgsd-" + family, member));
    t(name + " " + family + " choices", defaults.filter(value => value && value !== "none").sort(), live.filter(value => value !== "none").sort());
    t(name + " " + family + " reset", defaults.filter(value => value === ""), live.length ? [""] : []);
    t(name + " " + family + " explicit none", defaults.filter(value => value === "none"), live.filter(value => value === "none"));
  }
}
function rows(tree) {
  return findByClass(tree.c, "gsd-list-item-title").map(textOf);
}
function clickOption(widget, value) {
  if (!widget) return;
  widget.domNodes[0].value = value;
  widget.handleChangeEvent({});
}
function add(fields) {
  wiki.addTiddler(fields);
  return fields.title;
}
function change(tree, title) {
  tree.w.refresh({ [title]: { modified: true } });
}

const renderReferences = () => render(referenceDashboard, { variables: { currentTiddler: referenceDashboard } });
parity("Empty References", render(referenceSettings), renderReferences(), referenceMember);
add({ title: "Project one", tags: "$:/GSD/Project" });
add({ title: "Project two", tags: "$:/GSD/Project" });
add({ title: "Reference one", tags: "$:/GSD/Reference", gsd_project: "Project one" });
add({ title: "Reference two", tags: "$:/GSD/Reference", gsd_project: "Project two" });
add({ title: "$:/GSD/Archived reference", tags: "$:/GSD/Reference" });
add({ title: "$:/Other/System reference", tags: "$:/GSD/Reference" });
t("References excludes system titles, not ordinary references", rows(renderReferences()), ["Reference one", "Reference two"]);
const projectSelection = add({ title: "$:/config/hypergsd/reference-project-filter/selection", list: "[[Project two]]" });
const selectedReferences = renderReferences();
t("Project selection restricts rows", rows(selectedReferences), ["Reference two"]);
parity("Selected project", render(referenceSettings), selectedReferences, referenceMember);
wiki.deleteTiddler(projectSelection);

const renderSettings = () => render(null, { text: settingsMarkup });
const renderDashboard = () => render(null, { text: dashboardMarkup, variables: { currentTiddler: testHost } });
add({ title: testTag });
const declaredMember = {
  title: testMember, tags: [testTag], caption: "Test actions", "hgsd-type": "action", "hgsd-filter": testFilter, "hgsd-organisation-options": "-[priority]",
  text: "<$hgsd.list definition=<<thisTiddler>> />"
};
add(declaredMember);
let settings = renderSettings();
let dashboard = renderDashboard();
parity("Restricted empty Actions", settings, dashboard, testMember);
t("sorting and grouping share the organisation select", ["hgsd-sort", "hgsd-group"].map(field =>
  select(settings, field, testMember)?.parseTreeNode.tag), ["$hgsd-organisation-select", "$hgsd-organisation-select"]);
t("Priority is not offered for sorting", values(select(settings, "hgsd-sort", testMember)).includes(priority + "sort-by/priority"), false);
t("Priority is not offered for grouping", values(select(settings, "hgsd-group", testMember)).includes(priority + "group-by/priority"), false);
const action = add({ title: "Action one", tags: "$:/GSD/Action", gsd_status: "next", gsd_complete: "false" });
change(dashboard, action);
t("The tagged member supplies the list filter without rebinding the host", rows(dashboard), [action]);
parity("Restricted populated Actions", settings, dashboard, testMember);
t("Member heading keys host-specific persistence", select(dashboard, "hgsd-sort")?.getAttribute("tiddler"), testView);
const fold = findWidgets(dashboard.w, widget => widget.getAttribute("checked") === "hide" && widget.getAttribute("tiddler")?.startsWith("$:/temp/hypergsd/list-fold/"))[0];
t("Member heading keys fold state under the host", fold?.getAttribute("tiddler").startsWith("$:/temp/hypergsd/list-fold/" + testHost + "-Test actions-"), true);

const dateSort = main + "ui/sort-by/modified-desc";
const defaultSort = main + "ui/sort-by/default";
clickOption(select(settings, "hgsd-sort", testMember), dateSort);
change(dashboard, testDefault);
t("Settings writes the heading default", wiki.getTiddler(testDefault)?.fields["hgsd-sort"], dateSort);
t("The dashboard follows the default without a saved override", select(dashboard, "hgsd-sort")?.domNodes[0].value, dateSort);
const hidden = add({ title: "$:/config/hypergsd/SortBy/visibility/" + dateSort, text: "hide" });
change(settings, hidden);
change(dashboard, hidden);
parity("Hidden sort on refresh", settings, dashboard, testMember);
t("An unavailable saved default displays List default", select(settings, "hgsd-sort", testMember)?.domNodes[0].value, "");
t("Hiding the option does not touch the saved default", wiki.getTiddler(testDefault)?.fields["hgsd-sort"], dateSort);
wiki.deleteTiddler(hidden);
change(settings, hidden);
change(dashboard, hidden);
t("Restoring visibility restores the Settings choice", select(settings, "hgsd-sort", testMember)?.domNodes[0].value, dateSort);
add({ title: testView, "hgsd-sort": defaultSort });
change(dashboard, testView);
clickOption(select(settings, "hgsd-sort", testMember), "");
change(dashboard, testDefault);
t("List default clears the original field", wiki.getTiddler(testDefault)?.fields["hgsd-sort"], "");
t("A Settings write does not replace an instance override", wiki.getTiddler(testView).fields["hgsd-sort"], defaultSort);

const otherAction = add({ title: "Action two", tags: "$:/GSD/Action", gsd_complete: "false", gsd_project: "Project two" });
wiki.addTiddler(new $tw.Tiddler(wiki.getTiddler(action), { gsd_project: "Project two" }));
wiki.deleteTiddler(testView);
const descending = main + "ui/sort-by/title-desc";
const projectGroup = main + "ui/group-by/project";
add({ title: testDefault, "hgsd-sort": descending, "hgsd-group": projectGroup });
for (const [showSort, showGroup] of [[true, true], [false, true], [true, false], [false, false]]) {
  const visibility = `sort=${showSort}, group=${showGroup}`;
  add({ ...declaredMember, text: `<$hgsd.list definition=<<thisTiddler>> sort-control="${showSort ? "show" : "hide"}" group-control="${showGroup ? "show" : "hide"}" />` });
  dashboard = renderDashboard();
  settings = renderSettings();
  t(visibility + " controls", [!!select(dashboard, "hgsd-sort"), !!liveGroups(dashboard).length], [showSort, showGroup]);
  t(visibility + " Settings keeps both controls", [!!select(settings, "hgsd-sort", testMember), !!select(settings, "hgsd-group", testMember)], [true, true]);
  t(visibility + " applies saved ordering", rows(dashboard), [otherAction, action]);
  t(visibility + " applies saved grouping", findByClass(dashboard.c, "hgsd-group-title").map(textOf), ["Project two"]);
}

clickOption(select(settings, "hgsd-sort", testMember), defaultSort);
change(dashboard, testDefault);
t("Changing sort in Settings refreshes rows with Sort by hidden", rows(dashboard), [action, otherAction]);
clickOption(select(settings, "hgsd-group", testMember), "none");
change(dashboard, testDefault);
t("Changing grouping in Settings removes group headings with Group by hidden",
  findByClass(dashboard.c, "hgsd-group-title").map(textOf), []);
t("Settings changes leave both live controls hidden", [!!select(dashboard, "hgsd-sort"), !!liveGroups(dashboard).length], [false, false]);
add({ title: testDefault, "hgsd-sort": descending, "hgsd-group": projectGroup });
add({ title: testView, "hgsd-ungrouped": "no" });
change(dashboard, testDefault);
t("The Ungrouped checkbox is independent of the hidden Group by picker", findWidgets(dashboard.w,
  widget => (widget.getAttribute("uncheckactions") || "").includes('hgsd-ungrouped')).length, 1);
wiki.deleteTiddler(testView);

add(declaredMember);
for (const [label, text, host] of [
  ["Ordinary", "{{" + testMember + "}}", testMember],
  ["Template", "{{||" + testMember + "}}", testHost],
  ["Explicit", '<$transclude $tiddler="' + testMember + '" />', testHost]
]) {
  const standalone = render(null, { text, variables: { currentTiddler: testHost } });
  t(label + " transclusion has the declared rows", rows(standalone), [otherAction, action]);
  t(label + " transclusion keeps the native host", select(standalone, "hgsd-sort")?.getAttribute("tiddler"), "$:/config/hypergsd/Lists/views/" + host + "/Test actions");
}
const projectWithNext = add({ title: "Project with next action", tags: "$:/GSD/Project", gsd_status: "active", gsd_complete: "false" });
const projectWithoutNext = add({ title: "Project without next action", tags: "$:/GSD/Project", gsd_status: "active", gsd_complete: "false" });
add({ title: "A project next action", tags: "$:/GSD/Action", gsd_project: projectWithNext, gsd_status: "next", gsd_complete: "false" });
t("Projects without next actions subtracts using the action collection",
  rows(render(main + "ui/lists/no-next-action")), [projectWithoutNext]);

const narrowed = render(null, { text: '<$hgsd.list definition="' + testMember + '" refinement-filter="[match[Action two]]" />' });
t("A runtime refinement narrows the declared rows", rows(narrowed), [otherAction]);
add({ ...declaredMember, "hgsd-filter": "[match[Action two]] [match[Action one]] [[Project one]]", "hgsd-sort-default": "default" });
wiki.deleteTiddler(testDefault);
t("A union preserves branch order without admitting other GSD types", rows(renderDashboard()), [otherAction, action]);
add(declaredMember);

add({ ...declaredMember, "hgsd-filter": "[match[Action one]]" });
const wideningContext = render(null, { text: '<$hgsd.list definition="' + testMember + '" refinement-filter="[[Action two]]" />' });
t("A contextual filter cannot add a row outside the definition", rows(wideningContext), []);
add(declaredMember);
const blankDefinition = render(null, { text: '<$hgsd.list definition="" list-filter="[tag[$:/GSD/Action]]" />' });
t("An explicitly blank definition does not fall through to the inline filter", rows(blankDefinition), []);

const invalid = render(null, { text: '<$hgsd.list definition="Missing list" list-filter="[all[tiddlers]]" />' });
t("An invalid definition does not fall through to the inline filter", rows(invalid), []);

const customSort = add({ title: "Third-party project sort", tags: "$:/tags/hypergsd/SortBy", "hgsd-types": "project",
  "hgsd-organisation-key": "custom-project", caption: "Custom project sort" });
add({ ...declaredMember, "hgsd-type": "project", "hgsd-filter": "", "hgsd-organisation-options": "[priority] [custom-project]" });
const savedGroup = priority + "group-by/priority";
const savedSort = priority + "sort-by/priority";
dashboard = renderDashboard();
settings = renderSettings();
parity("Project definition with positive keys", settings, dashboard, testMember);
t("A third-party option and Priority are each offered once", values(select(settings, "hgsd-sort", testMember)).sort(), ["", savedSort, customSort]);
t("A single Priority option retains its live category", findByTag(dashboard.c, "optgroup").map(group =>
  [group.attributes.label, group.children.map(option => option.attributes.value)]), [["Priority", [savedSort]]]);

const sibling = add({ ...declaredMember, title: "Shared caption member", "hgsd-type": "reference", "hgsd-filter": "[!is[system]]", "hgsd-organisation-options": "" });
add({ title: testDefault, "hgsd-group": savedGroup, "hgsd-sort": savedSort });
settings = renderSettings();
t("A shared-heading Settings row keeps its own eligibility", [testMember, sibling].map(member =>
  select(settings, "hgsd-sort", member)?.domNodes[0].value), [savedSort, ""]);
t("The sibling's fallback does not overwrite the shared default", wiki.getTiddler(testDefault).fields["hgsd-sort"], savedSort);
clickOption(select(settings, "hgsd-group", sibling), "none");
t("Explicit None writes the grouping sentinel, not the reset value", wiki.getTiddler(testDefault).fields["hgsd-group"], "none");
wiki.deleteTiddler(sibling);

add({ ...declaredMember, "hgsd-organisation-options": "[not-registered]" });
parity("No eligible options", renderSettings(), renderDashboard(), testMember);

const opaqueFilter = "[match[Action one]]";
add({ ...declaredMember, "hgsd-filter": opaqueFilter, "hgsd-organisation-options": "",
  text: "DECLARED LIST BODY <$hgsd.list definition=<<thisTiddler>> />" });
let rowFilterExecutions = 0;
const filterTiddlers = wiki.filterTiddlers;
wiki.filterTiddlers = function(filter, ...args) {
  if (filter === opaqueFilter) rowFilterExecutions++;
  return filterTiddlers.call(this, filter, ...args);
};
settings = renderSettings();
t("Settings does not render the member body", textOf(settings.c).includes("DECLARED LIST BODY"), false);
t("Settings does not execute the member filter", rowFilterExecutions, 0);
dashboard = renderDashboard();
t("The live widget does execute the member filter", rowFilterExecutions > 0, true);
wiki.filterTiddlers = filterTiddlers;
parity("Explicit type evidence for a filter with no literal type tag", settings, dashboard, testMember);

const nonList = add({ title: "Not a list", caption: "Not a list", tags: [testTag], text: "Plain content" });
settings = renderSettings();
t("A member without a declared type has neither organisation control", [!!select(settings, "hgsd-sort", nonList), !!select(settings, "hgsd-group", nonList)], [false, false]);
finish("LIST SETTINGS");
