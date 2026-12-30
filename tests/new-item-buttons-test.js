const { boot, makeRender, t, finish } = require("./lib/harness");
const fixture = process.argv[2];
const { wiki, doc, $tw } = boot(fixture);
const render = makeRender(wiki, doc, $tw);
const data = "$:/temp/hypergsd/creation/data";
const state = "$:/temp/hypergsd/creation/state";
const realm = "$:/state/hypergsd/creation/default-realm";

function clickButtons(text, currentTiddler = "My dashboard") {
  for (const title of [data, state, realm]) wiki.deleteTiddler(title);
  const { w } = render(null, { text, variables: { currentTiddler } });
  const buttons = [];
  function visit(widget) {
    if (widget.parseTreeNode.tag === "$button" && widget.getAttribute("class", "").includes("gsd-list-new-button")) buttons.push(widget);
    widget.children.forEach(visit);
  }
  visit(w);
  let modal;
  w.addEventListener("tm-modal", event => { modal = event.paramObject; return false; });
  return buttons.map(button => {
    button.invokeActions(button, { type: "click" });
    const result = [modal?.["gsd-type"], modal?.["gsd-status"] || "", modal?.["gsd-calling-tiddler"],
      wiki.getTiddler(data)?.fields.gsd_project || "", wiki.getTiddler(data)?.fields.gsd_contact || "",
      wiki.filterTiddlers("[[$:/temp/hypergsd/creation/state]get[gsd_context]enlist-input[]]"), wiki.getTiddler(state)?.fields["hgsd-realm"] || ""];
    t("caller leaves the Capture realm unset", wiki.tiddlerExists(realm), false);
    for (const title of [data, state, realm]) wiki.deleteTiddler(title);
    modal = undefined;
    return result;
  });
}

t("copyable standalone list opens a next action even when empty", clickButtons('<$hgsd.list list-heading="My actions" list-filter="[tag[$:/GSD/Action]tag[Nothing here]]" add-button="<<hgsd-new-button-action>>" />'),
  [["action", "next", "My dashboard", "", "", [], ""]]);
t("the same button honours nested defaults without leaking to siblings", clickButtons(`
<$let hgsd-new-project="Outer project" hgsd-new-realm="Work">
  <$let hgsd-new-project="Inner project">
    <<hgsd-new-button-action waiting>>
  </$let>
  <<hgsd-new-button-project future>>
</$let>
<<hgsd-new-button-action>>`), [
  ["action", "waiting", "My dashboard", "Inner project", "", [], "Work"],
  ["project", "future", "My dashboard", "Outer project", "", [], "Work"],
  ["action", "next", "My dashboard", "", "", [], ""]
]);
t("legacy project procedure still uses its caller outside the project view", clickButtons("<<new-next-action-button>>", "Old project"),
  [["action", "next", "Old project", "Old project", "", [], ""]]);
const view = title => `<$transclude $tiddler="$:/plugins/yan/${title}" $mode="block" />`;
const ordered = results => results.sort((left, right) => left.slice(0, 2).join("/").localeCompare(right.slice(0, 2).join("/")));
wiki.addTiddler({ title: "My project", tags: ["$:/GSD/Project", "$:/GSD/Realm/Work"], gsd_status: "active", gsd_complete: "false" });
const projectButtons = [
  ...["future", "next", "waiting"].map(status => ["action", status, "My project", "My project", "", [], "Work"]),
  ["project", "active", "My project", "My project", "", [], "Work"]
];
if (fixture !== "fixture-absent") projectButtons.push(["reference", "", "My project", "My project", "", [], "Work"]);
t("project view supplies the project and realm to all its list buttons", ordered(clickButtons(view("hypergsd/ui/ViewTemplate/view-body-project"), "My project")), projectButtons);
if (fixture !== "fixture-absent") {
  t("optional procedures create their own types", clickButtons("<<hgsd-new-button-contact>>\n\n<<hgsd-new-button-reference>>"), [
    ["contact", "", "My dashboard", "", "", [], ""],
    ["reference", "", "My dashboard", "", "", [], ""]
  ]);
  t("optional page defaults seed contact and context titles", clickButtons('<$let hgsd-new-contact="My contact" hgsd-new-context="My context">\n\n<<hgsd-new-button-action future>>\n\n</$let>'),
    [["action", "future", "My dashboard", "", "My contact", ["My context"], ""]]);
  wiki.addTiddler({ title: "My contact", tags: ["$:/GSD/Contact", "$:/GSD/Realm/Work"] });
  t("contact view supplies the contact and realm to all its action buttons", ordered(clickButtons(view("hypergsd-contacts/ui/ViewTemplate/view-body-contact"), "My contact")),
    ["future", "next", "waiting"].map(status => ["action", status, "My contact", "", "My contact", [], "Work"]));
  t("legacy reference arguments still seed project and realm", clickButtons('<<new-reference-button "My project" Work>>'),
    [["reference", "", "My dashboard", "My project", "", [], "Work"]]);
}
finish("NEW ITEM BUTTONS");