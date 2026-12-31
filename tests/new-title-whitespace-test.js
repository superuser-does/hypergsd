"use strict";

const { boot, makeRender, resetFixtures, findByTag, t, finish } = require("./lib/harness");
const { $tw, wiki, doc } = boot();
const render = makeRender(wiki, doc, $tw);
const titleDraft = "$:/temp/hypergsd/creation/title";
const realmDraft = "$:/temp/hypergsd/add-realm-$:/temp/hypergsd/creation/state";
const realmState = "$:/state/hypergsd/creation/default-realm";
const modal = "$:/plugins/yan/hypergsd/ui/new-gsd-modal";
const fieldPicker = '<$hgsd.pick-field field="gsd_contact" list-filter="[tag[$:/GSD/Contact]]" id="contact" new-type="contact" />';
const appendPicker = '<$hgsd.pick-append field="gsd_prerequisites" list-filter="[tag[$:/GSD/Action]]" id="prereq" new-type="action" />';
const contactDraft = "$:/temp/hypergsd/add-contact-Host";
const prerequisiteDraft = "$:/temp/hypergsd/add-prereq-Host";
const setPick = (title, value) => wiki.addTiddler({title, "hgsd-pick": value});

function findWidget(widget, tag, predicate) {
  if (widget.parseTreeNode.tag === tag && predicate(widget)) return widget;
  for (const child of widget.children || []) {
    const found = findWidget(child, tag, predicate);
    if (found) return found;
  }
}

function button(widget, className) {
  return findWidget(widget, "$button", candidate => candidate.getAttribute("class") === className);
}

function click(widget) {
  const event = {type: "click"};
  widget.invokeActions(widget, event);
  if (widget.actions) widget.invokeActionString(widget.actions, widget, event);
}

function pressEnter(widget) {
  const keyboard = findWidget(widget, "$keyboard", candidate => candidate.getAttribute("key").includes("((input-accept))"));
  require("./lib/picker").accept(keyboard);
}

function renderModal() {
  return render(modal, { mode: "block", variables: {
    currentTiddler: "$:/temp/hypergsd/creation/state", "gsd-type": "action", "gsd-status": "next", "gsd-complete": "false"
  }}).w;
}

function submit(value) {
  wiki.addTiddler({title: titleDraft, "hgsd-title": value});
  click(button(renderModal(), "gsd-new-modal-btn"));
}

function checkAlert(source, existing, created) {
  const alerts = wiki.getTiddlersWithTag("$:/tags/Alert");
  t(source + " shows one temporary alert", alerts.map(title => title.startsWith("$:/temp/")), [true]);
  if (!alerts.length) return;
  const { c } = render("$:/core/ui/AlertTemplate", {mode: "block", variables: {currentTiddler: alerts[0]}});
  const targets = findByTag(c, "a").map(link => decodeURIComponent(link.attributes.href.slice(1)));
  t(source + " links both titles in order", targets, [existing, created]);
  wiki.deleteTiddler(alerts[0]);
}

function reset() {
  resetFixtures(wiki);
  wiki.addTiddler({title: "$:/config/hypergsd/creation/navigate-after/action", text: "no"});
  wiki.addTiddler({title: "Host", tags: ["$:/GSD/Action"], gsd_complete: "false"});
}

reset();
wiki.addTiddler({title: "Team  call", text: "keep me"});
submit("\tTeam  call  ");
t("modal trims before numbering an existing title", wiki.tiddlerExists("Team  call 1"), true);
t("modal preserves the existing tiddler", wiki.getTiddlerText("Team  call"), "keep me");
checkAlert("modal", "Team  call", "Team  call 1");
t("modal does not store the padded title", wiki.tiddlerExists("\tTeam  call  "), false);

const beforeBlank = wiki.filterTiddlers("[tag[$:/GSD/Action]sort[title]]");
const modalDrafts = [
  "$:/temp/hypergsd/add-project-$:/temp/hypergsd/creation/data",
  "$:/temp/hypergsd/add-contact-$:/temp/hypergsd/creation/data",
  "$:/temp/hypergsd/add-context-$:/temp/hypergsd/creation/state",
  "$:/state/hypergsd/edit-gsd_project-$:/temp/hypergsd/creation/data",
  realmDraft
];
for (const title of modalDrafts) setPick(title, "Draft");
setPick(contactDraft, "Panel draft");
submit(" \t ");
t("blank submission keeps every modal draft", modalDrafts.every(title => wiki.tiddlerExists(title)), true);
t("blank modal submission creates nothing", wiki.filterTiddlers("[tag[$:/GSD/Action]sort[title]]"), beforeBlank);
t("blank modal submission retains its draft", wiki.getTiddler(titleDraft)?.fields["hgsd-title"], " \t ");

wiki.addTiddler({title: realmState, text: "Home"});
wiki.addTiddler({title: "$:/temp/hypergsd/creation/state", "hgsd-realm": ""});
setPick(realmDraft, "  Shared  realm\t");
require("./lib/picker").accept(findWidget(renderModal(), "$keyboard", widget => widget.getVariable("tiddler") === realmDraft));
submit("With realm");
t("successful creation clears modal drafts", modalDrafts.filter(title => wiki.tiddlerExists(title)), []);
t("panel input survives modal creation", wiki.getTiddler(contactDraft)?.fields["hgsd-pick"], "Panel draft");
t("new realm uses one trimmed tag with internal spaces intact", wiki.getTiddler("With realm")?.fields.tags, ["$:/GSD/Action", "$:/GSD/Realm/Shared  realm"]);
submit("With default");
t("next creation uses the Capture realm", wiki.getTiddler("With default")?.fields.tags, ["$:/GSD/Action", "$:/GSD/Realm/Home"]);
wiki.addTiddler({title: "$:/temp/hypergsd/creation/state", "hgsd-realm": "new"});
submit("Literal realm");
t("new is a realm name, not a picker command", wiki.getTiddler("Literal realm").fields.tags, ["$:/GSD/Action", "$:/GSD/Realm/new"]);
wiki.addTiddler({title: "$:/temp/hypergsd/creation/state", "hgsd-realm": ""});
setPick(realmDraft, "   ");
submit("Without realm");
t("blank new realm adds no tag", wiki.getTiddler("Without realm")?.fields.tags, ["$:/GSD/Action"]);
wiki.addTiddler({title: "$:/temp/hypergsd/creation/state", "hgsd-realm": ""});
submit("Explicit no realm");
t("no realm overrides the default for one item", wiki.getTiddler("Explicit no realm")?.fields.tags, ["$:/GSD/Action"]);
wiki.addTiddler({title: "Office", tags: ["GSD/Contexts"]});
wiki.addTiddler({title: "$:/state/hypergsd/creation/default-context", text: "Office"});
for (const title of ["First default", "Second default"]) {
  submit(title);
  const tags = wiki.getTiddler(title)?.fields.tags || [];
  t(title + " inherits both Capture defaults", tags.includes("$:/GSD/Realm/Home") && tags.includes("Office"), true);
}

t("blank and unique modal titles need no alert", wiki.getTiddlersWithTag("$:/tags/Alert"), []);
reset();
const renderField = () => render(null, {text: fieldPicker, variables: {currentTiddler: "Host"}}).w;
const renderAppend = () => render(null, {text: appendPicker, variables: {currentTiddler: "Host"}}).w;
setPick(contactDraft, "  New  contact ");
click(button(renderField(), "hgsd-create-and-add"));
t("picker button creates a trimmed title", wiki.tiddlerExists("New  contact"), true);
t("picker button links to the actual title", wiki.getTiddler("Host").fields.gsd_contact, "New  contact");
wiki.addTiddler({title: "$:/state/hypergsd/edit-gsd_contact-Host", text: "yes"});
setPick(contactDraft, " \t ");
pressEnter(renderField());
t("whitespace-only Enter does not clear an existing field", wiki.getTiddler("Host").fields.gsd_contact, "New  contact");

wiki.addTiddler({title: "Existing action", tags: ["$:/GSD/Action"]});
setPick(prerequisiteDraft, "  Existing action ");
pressEnter(renderAppend());
t("picker creation trims before numbering a collision", wiki.tiddlerExists("Existing action 1"), true);
checkAlert("picker", "Existing action", "Existing action 1");
t("picker Enter links to the newly created title", wiki.getTiddlerList("Host", "gsd_prerequisites"), ["Existing action 1"]);
t("picker Enter did not create the padded title", wiki.tiddlerExists("  Existing action "), false);

setPick(prerequisiteDraft, "  New dependency\t");
pressEnter(renderAppend());
t("picker Enter creates and links the trimmed title", [wiki.tiddlerExists("New dependency"), wiki.getTiddlerList("Host", "gsd_prerequisites")], [true, ["Existing action 1", "New dependency"]]);
setPick(prerequisiteDraft, "   ");
const beforeBlankPick = wiki.filterTiddlers("[tag[$:/GSD/Action]sort[title]]");
pressEnter(renderAppend());
t("picker Enter with whitespace only creates nothing", wiki.filterTiddlers("[tag[$:/GSD/Action]sort[title]]"), beforeBlankPick);
t("picker Enter with whitespace only adds nothing", wiki.getTiddlerList("Host", "gsd_prerequisites"), ["Existing action 1", "New dependency"]);

wiki.addTiddler({title: " Legacy action ", tags: ["$:/GSD/Action"]});
wiki.addTiddler({title: "Legacy action", tags: ["$:/GSD/Action"]});
setPick(prerequisiteDraft, " Legacy action ");
pressEnter(renderAppend());
t("picker preserves an exact match to a legacy padded title", wiki.getTiddlerList("Host", "gsd_prerequisites"), ["Existing action 1", "New dependency", " Legacy action "]);

t("unique titles and exact selections need no alert", wiki.getTiddlersWithTag("$:/tags/Alert"), []);
finish("NEW TITLE WHITESPACE");
