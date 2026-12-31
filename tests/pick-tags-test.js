"use strict";

const {boot, makeRender, t, finish} = require("./lib/harness");
const {results, pick, accept, click, addButton} = require("./lib/picker");
const {$tw, wiki, doc} = boot(process.argv[2]);
const render = makeRender(wiki, doc, $tw);
const state = "$:/temp/hypergsd/creation/state";
const draft = "$:/temp/hypergsd/add-realm-" + state;
const defaultRealm = "$:/state/hypergsd/creation/default-realm";
const prefix = "$:/GSD/Realm/";
const variables = {currentTiddler: state, "gsd-type": "action", "gsd-status": "next", "gsd-complete": "false"};
function modal(caller = "") {
  return render("$:/plugins/yan/hypergsd/ui/new-gsd-modal", {mode: "block", variables: {...variables, "gsd-calling-tiddler": caller}}).w;
}
function find(widget, tag, test) {
  if (widget.parseTreeNode.tag === tag && test(widget)) return widget;
  for (const child of widget.children || []) {
    const match = find(child, tag, test);
    if (match) return match;
  }
}
function submit(title, caller) {
  wiki.setText("$:/temp/hypergsd/creation/title", "hgsd-title", null, title);
  click(find(modal(caller), "$button", button => button.getAttribute("class") === "gsd-new-modal-btn"));
  return wiki.getTiddlerList(title, "tags").filter(tag => tag.startsWith(prefix)).sort();
}
function enter(text) {
  wiki.setText(draft, "hgsd-pick", null, text);
  accept(find(modal(), "$keyboard", keyboard => keyboard.getVariable("tiddler") === draft));
}
const picked = () => wiki.getTiddlerList(state, "hgsd-realms");
wiki.addTiddler({title: "Caller", tags: [prefix + "Work", prefix + "Shared space"]});
wiki.addTiddler({title: "Home example", tags: [prefix + "Home"]});
wiki.addTiddler({title: "$:/config/hypergsd/filters/realms", list: [prefix + "Home"]});
wiki.setText(defaultRealm, "text", null, "Home");
wiki.setText("$:/state/popup/pick-realm-" + state, "text", null, "(0,0,1,1)");
t("all other realms are offered by name even outside Review scope", results(modal()).map(button => button.getAttribute("data-pick")), ["Shared space", "Work"]);
pick(results(modal()), "Shared space");
t("fine click appends a multi-word realm", picked(), ["Shared space"]);
enter("   ");
enter("  Family life  ");
enter("Family life");
t("new names are trimmed and not duplicated", picked(), ["Shared space", "Family life"]);
click(find(modal(), "$button", button => button.getAttribute("data-remove-tag") === prefix + "Home"));
t("removal suppresses the default for one item", submit("First"), [prefix + "Family life", prefix + "Shared space"]);
t("no realm tiddler is created", [wiki.tiddlerExists("Family life"), wiki.tiddlerExists(prefix + "Family life")], [false, false]);
t("next item uses the unchanged default", submit("Second"), [prefix + "Home"]);
enter("Work");
t("caller union is independent of explicit picks", submit("Third", "Caller"), [prefix + "Home", prefix + "Shared space", prefix + "Work"]);
const capture = () => render("$:/plugins/yan/hypergsd/ui/sidebar/capture/default-realm", {mode: "block"}).w;
const captureDraft = "$:/temp/hypergsd/add-default-realm-" + defaultRealm;
click(find(capture(), "$button", button => button.getAttribute("class").includes("hgsd-clear-button")));
t("Capture can be cleared", wiki.getTiddlerText(defaultRealm), "");
const captureInput = () => find(capture(), "$keyboard", keyboard => keyboard.getVariable("tiddler") === captureDraft);
t("Capture starts with just the add button", !!captureInput(), false);
function chooseDefault(name) {
  click(find(capture(), "$button", button => button.getAttribute("aria-expanded") === "false"));
  wiki.setText(captureDraft, "hgsd-pick", null, name);
  accept(captureInput());
  t("Capture closes after adding " + name, !!captureInput(), false);
}
chooseDefault("Shared space");
chooseDefault("Work");
t("Capture keeps multi-word defaults intact", wiki.getTiddlerList(defaultRealm, "list"), ["Shared space", "Work"]);
function removeRealm(tree, name) {
  click(find(tree, "$button", button => button.getAttribute("data-remove-tag") === prefix + name));
}
removeRealm(modal(), "Work");
t("one modal removal keeps the other default", submit("Fourth"), [prefix + "Shared space"]);
t("both defaults return on the next item", submit("Fifth"), [prefix + "Shared space", prefix + "Work"]);
removeRealm(capture(), "Shared space");
t("Capture removal affects subsequent items", submit("Sixth"), [prefix + "Work"]);
const contextMember = "$:/plugins/yan/hypergsd-contexts/ui/sidebar/capture/default-context";
if (wiki.getTiddler(contextMember)) {
  // Prefixes affect tag identity, not whether a backing tiddler is created.
  const custom = () => render(null, {text: `<$hgsd.pick-tags tiddler="Custom" field="list" id="custom"
    label="Places" tag-prefix="Place/" new-type="context"
    tag-filter="[tag[GSD/Contexts]removeprefix[Place/]]"/>`}).w;
  const customDraft = "$:/temp/hypergsd/add-custom-Custom";
  wiki.addTiddler({title: "Place/Draft", "draft.of": "Place/Park", tags: ["GSD/Contexts"]});
  wiki.setText(customDraft, "hgsd-pick", null, "Draft");
  accept(find(custom(), "$keyboard", () => true));
  t("typing a hidden draft cannot bypass the results filter", wiki.getTiddlerList("Custom", "list"), []);
  wiki.addTiddler({title: "Garden", text: "Unrelated short title"});
  wiki.setText(customDraft, "hgsd-pick", null, "Garden");
  accept(find(custom(), "$keyboard", () => true));
  t("Enter creates the full tag title despite an unrelated short title", wiki.getTiddlerList("Place/Garden", "tags"), ["GSD/Contexts"]);
  wiki.setText(customDraft, "hgsd-pick", null, "Town hall");
  click(find(custom(), "$button", button => button.getAttribute("class") === "hgsd-create-and-add"));
  t("the creation button also creates a prefixed context", wiki.getTiddlerList("Place/Town hall", "tags"), ["GSD/Contexts"]);
  t("both paths store short names", wiki.getTiddlerList("Custom", "list"), ["Garden", "Town hall"]);
  const defaults = "$:/state/hypergsd/creation/default-context";
  const contextDraft = "$:/temp/hypergsd/add-default-context-" + defaults;
  const contexts = () => render(contextMember, {mode: "block"}).w;
  wiki.addTiddler({title: "At home", tags: ["GSD/Contexts"]});
  wiki.addTiddler({title: "On foot", tags: ["GSD/Contexts"]});
  wiki.setText(defaults, "text", null, "At home");
  wiki.addTiddler({title: "Ordinary note", text: "Not a context"});
  click(find(contexts(), "$button", button => button.getAttribute("aria-expanded") === "false"));
  for (const [host, tree, input, target, field] of [
    ["Modal", modal, "$:/temp/hypergsd/add-context-" + state, state, "gsd_context"],
    ["Capture", contexts, contextDraft, defaults, "list"]
  ]) {
    wiki.setText(input, "hgsd-pick", null, "Ordinary note");
    const keyboard = find(tree(), "$keyboard", widget => widget.getVariable("tiddler") === input);
    t(host + " does not offer Add for a non-context", !!addButton(tree()), false);
    accept(keyboard);
    t(host + " rejects a non-context on Enter", wiki.getTiddlerList(target, field), []);
    t(host + " keeps the rejected draft editable", wiki.getTiddler(input).fields["hgsd-pick"], "Ordinary note");
    wiki.deleteTiddler(input);
  }
  click(find(contexts(), "$button", button => button.getAttribute("aria-expanded") === "true"));
  function chooseContext(name) {
    click(find(contexts(), "$button", button => button.getAttribute("aria-expanded") === "false"));
    wiki.setText(contextDraft, "hgsd-pick", null, name);
    accept(find(contexts(), "$keyboard", keyboard => keyboard.getVariable("tiddler") === contextDraft));
    t("context picker closes after adding " + name, !!find(contexts(), "$keyboard", () => true), false);
  }
  chooseContext("On foot");
  chooseContext("At the park");
  t("new default is a context", wiki.getTiddlerList("At the park", "tags").includes("GSD/Contexts"), true);
  function contextTags(title) {
    submit(title);
    return wiki.filterTiddlers("[[" + title + "]tags[]tag[GSD/Contexts]sort[]]");
  }
  const remove = (tree, name) => click(find(tree, "$button", button => button.getAttribute("data-remove-tag") === name));
  remove(modal(), "On foot");
  t("one-off removal retains the other defaults", contextTags("Seventh"), ["At home", "At the park"]);
  t("legacy and list defaults return together", contextTags("Eighth"), ["At home", "At the park", "On foot"]);
  remove(contexts(), "At home");
  t("Capture removes only the chosen context", contextTags("Ninth"), ["At the park", "On foot"]);
}
finish("Tag pickers");
