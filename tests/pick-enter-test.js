// Exercise the key binding as well as the commit action: a missing binding must not pass as a no-op.
const {boot, makeRender, findByTag, t, finish} = require("./lib/harness");
const {$tw, wiki, doc} = boot();
const render = makeRender(wiki, doc, $tw);
const host = "Host action";
const pick = "$:/temp/hypergsd/add-prereq-" + host;
const variables = {currentTiddler: host};

function pressEnter(tree, label) {
  const keyboards = [];
  function visit(widget) {
    if (widget.parseTreeNode.tag === "$keyboard" && findByTag(widget.domNode, "input").length) keyboards.push(widget);
    (widget.children || []).forEach(visit);
  }
  visit(tree);
  const event = {
    type: "keydown", key: "Enter", code: "Enter", keyCode: 13,
    ctrlKey: false, shiftKey: false, altKey: false, metaKey: false,
    preventDefault() { this.prevented = true; },
    stopPropagation() { this.stopped = true; }
  };
  // fakeDOM does not bubble key events. Offer Enter to the innermost keyboard first.
  for (const keyboard of keyboards.reverse()) {
    keyboard.handleChangeEvent(event);
    if (event.stopped) break;
  }
  t(label + ": Enter handled", [event.prevented, event.stopped], [true, true]);
}

for (const title of ["Old dependency", "New dependency", host]) {
  wiki.addTiddler({title, tags: ["$:/GSD/Action"], gsd_complete: "false", gsd_status: "next"});
}
wiki.addTiddler(new $tw.Tiddler(wiki.getTiddler(host), {
  gsd_prerequisites: "[[Old dependency]]", modified: "20200101000000000"
}));
const panel = render("$:/plugins/yan/hypergsd/ui/panel/prereq", {variables});
function type(value) {
  wiki.addTiddler({title: pick, "hgsd-pick": value});
  panel.w.refresh({[pick]: {modified: true}});
}

function expectNoWrite(label) {
  const original = wiki.getTiddler(host);
  const counts = () => [wiki.getChangeCount(host), wiki.getChangeCount(pick)];
  const before = counts();
  pressEnter(panel.w, label);
  t(label + ": no host or picker refresh queued", counts(), before);
  t(label + ": original prerequisites and timestamp retained", wiki.getTiddler(host) === original, true);
}

expectNoWrite("untouched Depends on");
type("New dependency");
type("");
expectNoWrite("erased selection");
type("   ");
expectNoWrite("spaces only");
type("New dependency");
pressEnter(panel.w, "existing title");
t("populated Enter appends once", wiki.getTiddlerList(host, "gsd_prerequisites"), ["Old dependency", "New dependency"]);
panel.w.refresh({[host]: {modified: true}, [pick]: {modified: true}});
expectNoWrite("second Enter after append");

const editor = "$:/state/hypergsd/edit-gsd_contact-" + host;
wiki.addTiddler(new $tw.Tiddler(wiki.getTiddler(host), {gsd_contact: "Existing contact"}));
wiki.addTiddler({title: editor, text: "yes"});
const contact = render(null, {variables, text: '<$hgsd.pick-field field="gsd_contact" id="contact" list-filter="[tag[$:/GSD/Contact]]" new-type="contact" />'});
pressEnter(contact.w, "empty contact editor");
t("empty Enter deliberately clears the contact and closes its editor",
  [wiki.getTiddler(host).fields.gsd_contact, wiki.getTiddler(editor).fields.text], ["", ""]);
finish("PICK ENTER");
