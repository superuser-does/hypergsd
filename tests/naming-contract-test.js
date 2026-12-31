"use strict";

const {boot, makeRender, findByTag, findByClass, textOf, t, finish} = require("./lib/harness");
const {wiki, doc, $tw} = boot();
const render = makeRender(wiki, doc, $tw);
const tags = "$:/tags/hypergsd/";
const members = name => Array.from(wiki.getTiddlersWithTag(tags + name));
const names = name => members(name).map(title => title.split("/").pop()).sort();
const fields = title => wiki.getTiddler(title).fields;

t("the two item views join Lists", names("Settings/Lists"), ["contact-list", "context-list", "dashboards", "fragments", "project-view"]);
const captions = name => members(name).map(title => wiki.renderText("text/plain", "text/vnd.tiddlywiki", fields(title).caption));
t("the item views have distinct captions", captions("Settings/Lists").filter(text => /^(Contact|Context) view$/.test(text)).sort(), ["Contact view", "Context view"]);
t("the contact dashboard keeps its caption", captions("Settings/Lists/Dashboard").includes("Contacts dashboard"), true);
t("no singular settings tag", members("Settings/List"), []);
t("dashboard tabs stay nested", members("Settings/Lists/Dashboard").length, 12);
t("all hosts share portion hints", ["Hint", "Hint/Numbered"].map(key => !!wiki.getTiddlerText("$:/language/hypergsd/Settings/Portions/" + key)), [true, true]);
t("shared full-width portion captions", ["Top", "Bottom"].map(position => wiki.getTiddlerText("$:/language/hypergsd/Settings/Portions/" + position + "/Caption")), ["Top, full-width", "Bottom, full-width"]);
for (const mode of ["default", "all", "numbered", "none"]) {
  const argument = mode === "default" ? "" : `portion-options="${mode}"`;
  const {c} = render(null, {text: `<$transclude $variable="hgsd-visibility-list" tag-list="$:/tags/hypergsd/PanelTemplate" visibility-base="$:/config/hypergsd/PanelTemplate/visibility/" fold-visibility-base="$:/config/hypergsd/PanelTemplate/visibility-when-folded/" ${argument}/>`});
  const label = argument || "default portion options";
  const all = mode === "default" || mode === "all";
  const pickers = findByClass(c, "hgsd-portion-picker");
  t(label + " keeps the tag note", textOf(c).includes(wiki.getTiddlerText("$:/language/hypergsd/Settings/TagBasis/Prompt")), true);
  t(label + " explains numbered portions", textOf(c).includes("/Portion/1"), mode !== "none");
  t(label + " explains full-width portions", textOf(c).includes("/Portion/Top"), all);
  t(label + " preserves fold controls", findByClass(c, "hgsd-fold-picker").length > 0, true);
  t(label + " controls picker visibility", pickers.length > 0, mode !== "none");
  if (mode === "none") continue;
  const picker = pickers[0];
  const positions = findByTag(picker, "option").map(option => option.attributes.value.split("/").pop());
  t(label + " controls both positions", positions.filter(position => !/^\d+$/.test(position)), all ? ["Top", "Bottom"] : []);
  t(label + " keeps numbered portions", positions.includes("1"), true);
  const hint = "$:/language/hypergsd/Settings/Portions/Hint" + (all ? "" : "/Numbered");
  t(label + " selects the matching hint", picker.attributes.title.startsWith(wiki.getTiddlerText(hint)), true);
}
t("project lists at the bottom", members("ProjectView/Portion/Bottom").length, 2);
t("controls match the resolved list heading", members("ListControls").map(title => fields(title)["hgsd-host-list-heading"]).sort(), ["Actions by contact", "References"]);
t("type keys stay singular", members("Types").map(title => fields(title)["hgsd-type"]).sort(), ["action", "contact", "context", "project", "reference"]);
t("alert shifts", names("Ticklers/Shifts/Alert"), ["day", "week"]);
t("panel shifts", names("Ticklers/Shifts/Panel"), ["day", "month", "week", "year"]);
for (const title of members("Ticklers/Shifts/Panel")) {
  const member = fields(title);
  t(title + " uses caption and shift duration", !!member.caption && !!member["hgsd-shift-days"] && !("label" in member) && !("days" in member), true);
}
for (const title of ["Alpha", "Bravo"]) wiki.addTiddler({title, tags: ["$:/GSD/Action"], gsd_complete: "false"});
function titles(attributes) {
  const {c} = render(null, {variables: {currentTiddler: "Host"}, text: '<$hgsd.list list-heading="Test" list-filter="[tag[$:/GSD/Action]]" ' + attributes + '/>'});
  return findByClass(c, "gsd-list-item-title").map(element => textOf(element).trim());
}
t("inline key does not enable sorting", titles('sort-default="title-desc"'), ["Alpha", "Bravo"]);
t("hidden control still applies the key", titles('sort-enabled="yes" sort-control="hide" sort-default="title-desc"'), ["Bravo", "Alpha"]);
wiki.addTiddler({title: "$:/config/hypergsd/Lists/views/Host/Test", "hgsd-sort": "$:/plugins/yan/hypergsd/ui/sort-by/title-desc"});
t("enabled sorting reads saved full member titles", titles('sort-enabled="yes" sort-control="hide"'), ["Bravo", "Alpha"]);
t("disabled sorting leaves the choice idle", titles('sort-enabled="no"'), ["Alpha", "Bravo"]);
wiki.addTiddler({title: "$:/config/hypergsd/filters/realms", list: ["no-realm"]});
wiki.addTiddler({title: "Charlie", tags: ["$:/GSD/Action", "$:/GSD/Realm/Work"]});
wiki.addTiddler({title: "$:/state/popup/pick-scope-GSD/Test", text: "(0,0,0,0)"});
for (const direction of ["own", "item"]) {
  for (const [scope, expected] of [["", ["Alpha", "Bravo"]], ['realm-scope=""', ["Alpha", "Bravo", "Charlie"]], ['realm-scope="[[$:/GSD/Realm/Work]]"', ["Charlie"]]]) {
    const {c} = render(null, {text: '<$hgsd.pick-append field="gsd_prerequisites" id="scope" direction="' + direction + '" list-filter="[tag[$:/GSD/Action]]" ' + scope + '/>'});
    const options = findByTag(c, "button").map(element => element.attributes["data-pick"]).filter(Boolean);
    t(direction + " honours " + (scope || "the default realm selection"), options, expected);
  }
}
finish("Naming contracts");
