"use strict";

const {boot, makeRender, findByClass, findByTag, textOf, resetFixtures, t, finish} = require("./lib/harness");
const {$tw, wiki, doc} = boot();
const render = makeRender(wiki, doc, $tw);
const plugin = "$:/plugins/yan/hypergsd";
const prioritySort = plugin + "-priorities/ui/sort-by/priority";
const priorityGroup = plugin + "-priorities/ui/group-by/priority";
const defaultOrder = plugin + "/ui/sort-by/default";
const view = "$:/config/hypergsd/Lists/views/GSD/Test/Options";
const defaults = "$:/config/hypergsd/Lists/defaults/Options";
const list = (options, extra = "", filter = "[tag[$:/GSD/Action]]") => {
  const {w, c} = render(undefined, {text: '<$hgsd.list list-heading="Options" group-enabled="yes" sort-enabled="yes" list-filter="' + filter + '" organisation-options="' + options + '" ' + extra + ' />'});
  const strip = () => findByClass(c, "hgsd-group-strip")[0];
  const select = () => findByTag(strip(), "select")[0];
  return {
    w, c, strip, select,
    groups: () => findByClass(c, "hgsd-group-option").map(textOf),
    sorts: () => findByTag(select(), "option").map(option => option.attributes.value),
    rows: () => findByClass(c, "gsd-list-item-title").map(textOf),
    selected: () => findByClass(strip(), "tc-radio-selected").map(textOf)
  };
};

resetFixtures(wiki);
const restricted = list("-[priority] -[status]");
t("exclude a shared key on an empty list", restricted.sorts().includes(prioritySort), false);
t("exclude both grouping keys without restoring hidden Status", restricted.groups().includes("Priority"), false);
t("unrelated options survive", [restricted.groups().includes("Projects"), restricted.sorts().includes(defaultOrder)], [true, true]);
t("another list still offers Priority", list("").sorts().includes(prioritySort), true);
const only = list("[priority] [project]");
t("include only matching grouping keys in tag order", only.groups(), ["None", "Projects", "Priority"]);
t("the only sorting option retains its category", [only.sorts(), findByTag(only.select(), "optgroup").map(group => group.attributes.label)], [[prioritySort], ["Priority"]]);
t("an allowlist cannot enable an irrelevant option", list("[priority]", "", "[tag[$:/GSD/Reference]]").strip() === undefined, true);
t("an allowlist cannot enable a Settings-hidden option", list("[status]").strip() === undefined, true);
t("group-only matches omit the empty sort control", findByTag(list("[project]").strip(), "select").length, 0);
t("native filters receive the eligible keys", list("[prefix[title-]]").sorts(), [plugin + "/ui/sort-by/title-asc", plugin + "/ui/sort-by/title-desc"]);
const modified = list("[modified-desc] [modified-asc]");
t("both modification directions use explicit keys", modified.sorts(), [plugin + "/ui/sort-by/modified-desc", plugin + "/ui/sort-by/modified-asc"]);
t("modification labels remain localised", findByTag(modified.select(), "option").map(textOf), ["Recently modified", "Oldest modified"]);
t("deprecated group-members overrides remain authoritative", list("-[priority]", 'group-members="[[' + priorityGroup + ']]"').groups(), ["None", "Priority"]);

wiki.addTiddlers([
  {title: "A item", tags: ["$:/GSD/Action"], gsd_priority: "C"},
  {title: "Z item", tags: ["$:/GSD/Action"], gsd_priority: "A"},
  {title: view, "hgsd-sort": prioritySort, "hgsd-group": priorityGroup},
  {title: defaults, "hgsd-sort": prioritySort, "hgsd-group": priorityGroup}
]);
const saved = list("-[priority]");
t("excluded saved choices and defaults do not reorder or group items", saved.rows(), ["A item", "Z item"]);
t("controls display the applied fallback", [saved.select().value, saved.selected()], [defaultOrder, ["None"]]);
t("saved choices survive", [wiki.getTiddler(view).fields["hgsd-sort"], wiki.getTiddler(view).fields["hgsd-group"]], [prioritySort, priorityGroup]);
wiki.addTiddler({title: view, "hgsd-sort": plugin + "/ui/sort-by/title-desc", "hgsd-group": "none"});
saved.w.refresh({[view]: {modified: true}});
t("a new allowed choice applies on refresh", saved.rows(), ["Z item", "A item"]);
wiki.deleteTiddler(view);
wiki.deleteTiddler(defaults);

for (const family of ["GroupBy", "SortBy"]) {
  const legacy = family === "SortBy" ? "hgsd-sort-key" : "hgsd-group-key";
  wiki.addTiddlers([
    {title: "Example " + family, tags: ["$:/tags/hypergsd/" + family], "hgsd-organisation-key": "example", [legacy]: "old"},
    {title: "Legacy " + family, tags: ["$:/tags/hypergsd/" + family], [legacy]: "legacy"}
  ]);
}
const custom = list("[example] [legacy]");
t("shared key takes precedence and legacy caption fallbacks survive", custom.groups(), ["None", "example", "legacy"]);
t("third-party keys work for uncategorised options", findByTag(custom.select(), "option").map(textOf), ["example", "legacy"]);
t("unknown keys cannot invent options", list("[old]").strip() === undefined, true);
finish("ORGANISATION OPTIONS");
