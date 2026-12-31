const {boot, makeRender, findByClass, textOf, t, finish} = require("./lib/harness");
const {results} = require("./lib/picker");
const {$tw, wiki, doc} = boot();
const render = makeRender(wiki, doc, $tw);
const host = "Picker host", pick = "$:/temp/hypergsd/add-test-" + host;
wiki.addTiddler({title: host, gsd_project: "Work"});
wiki.addTiddler({title: "$:/state/popup/pick-test-" + host, text: "(0,0,1,1)"});
for (const [title, project] of [["First", "Work"], ["Second", "Work"], ["Another", "Home"], ["Missing", undefined], ["Blank", ""]]) {
  wiki.addTiddler({title, gsd_project: project, tags: ["Candidate"]});
}
wiki.addTiddler({title: "Draft of First", "draft.of": "First", tags: ["Candidate"]});
function open(value, attributes = "") {
  if (value === undefined) wiki.deleteTiddler(pick);
  else wiki.addTiddler({title: pick, "hgsd-pick": value});
  return render(null, {variables: {currentTiddler: host},
    text: `<$hgsd.pick tiddler="${pick}" list-filter="[tag[Candidate]]" id="test" ${attributes}/>`});
}
const values = tree => results(tree.w).map(button => button.getAttribute("data-pick"));
for (const value of [undefined, ""]) {
  t("empty input excludes drafts: " + value, values(open(value)), ["Another", "Blank", "First", "Missing", "Second"]);
}
t("title search", values(open("irs")), ["First"]);
t("extended search includes project", values(open("Work", 'search-mode="extended"')), ["First", "Second"]);
t("no results means no empty menu", findByClass(open("no such title").c, "hgsd-pick-results").length, 0);
const grouped = open("", 'group-by="gsd_project" none-group-label="Unassigned"');
t("current project first, then other projects, then blank and missing", values(grouped), ["First", "Second", "Another", "Blank", "Missing"]);
t("a heading per group", findByClass(grouped.c, "tc-prompt").map(textOf), ["Work", "Home", "Unassigned"]);

function findKeyboard(widget) {
  if (widget.parseTreeNode.tag === "$keyboard") return widget;
  return (widget.children || []).map(findKeyboard).find(Boolean);
}
for (const kind of ["field", "append"]) {
  wiki.addTiddler({title: host, gsd_project: "Work"});
  wiki.deleteTiddler(pick);
  wiki.addTiddler({title: "$:/state/popup/pick-test-" + host, text: "(0,0,1,1)"});
  const {w, c} = render(null, {variables: {currentTiddler: host},
    text: `<$hgsd.pick-${kind} field="chosen" list-filter="[tag[Candidate]]" id="test" group-by="gsd_project"/>`});
  const keyboard = findKeyboard(w);
  function press(key, keyCode) {
    keyboard.handleChangeEvent({type: "keydown", key, code: key, keyCode,
      ctrlKey: false, altKey: false, shiftKey: false, metaKey: false,
      preventDefault() {}, stopPropagation() {}});
    w.refresh({[pick]: {modified: true}, [keyboard.getVariable("selectionStateTitle")]: {modified: true}});
  }
  for (const title of ["First", "Second", "Another", "Blank", "Missing"]) {
    press("ArrowDown", 40);
    t(kind + " previews " + title + " without committing",
      [findByClass(c, "tc-list-item-selected").map(textOf), wiki.getTiddler(host).fields.chosen], [[title], undefined]);
  }
  press("Escape", 27);
  t(kind + " Escape restores the empty query", wiki.getTiddler(pick).fields["hgsd-pick"], "");
  press("ArrowUp", 38);
  require("./lib/picker").accept(keyboard);
  t(kind + " Up then Enter commits the last candidate", wiki.getTiddler(host).fields.chosen, "Missing");
}
finish("PICK RESULTS");