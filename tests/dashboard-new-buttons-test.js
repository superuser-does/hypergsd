const { boot, makeRender, findByClass, findByTag, textOf, t, finish } = require("./lib/harness");
const { wiki, doc, $tw } = boot();
const render = makeRender(wiki, doc, $tw);
const dashboard = "GSD/Dashboard";
const modalTitle = "$:/plugins/yan/hypergsd/ui/new-gsd-modal";
const state = "$:/temp/gsd-new-state";
const draftTitle = "$:/temp/gsd-new-title";
const quickAdds = container => findByClass(container, "gsd-list-new-button");
function findButton(widget, node) {
  if (widget.parseTreeNode.tag === "$button" && widget.domNodes.includes(node)) return widget;
  for (const child of widget.children) {
    const found = findButton(child, node);
    if (found) return found;
  }
}
function findCreate(widget) {
  if (widget.parseTreeNode.tag === "$button" && widget.getAttribute("class") === "gsd-new-modal-btn") return widget;
  for (const child of widget.children) {
    const found = findCreate(child);
    if (found) return found;
  }
}
function renderPage(currentTiddler) {
  return render(currentTiddler, { variables: { currentTiddler } });
}
function buttonsByHeading(container) {
  return new Map(findByClass(container, "gsd-list-heading").map(heading => [textOf(findByTag(heading, "label")[0]), quickAdds(heading)]));
}

t("collapsed dashboard offers only five quick-add buttons", quickAdds(renderPage(dashboard).c).length, 5);
for (const status of ["next", "waiting", "future"]) {
  wiki.addTiddler({ title: `$:/config/hypergsd/Lists/Dashboard/visibility/$:/plugins/yan/hypergsd-contacts/ui/lists/${status}-action-list-by-contact`, text: "show" });
}
for (const type of ["actions", "projects"]) {
  wiki.addTiddler({ title: `$:/state/hypergsd/show-completed/${type}@${dashboard}`, text: "show" });
}
for (const type of ["action", "project"]) {
  wiki.addTiddler({ title: `$:/config/hypergsd/new-${type}-navigate`, text: "no" });
}

const { w, c } = renderPage(dashboard);
const byHeading = buttonsByHeading(c);
for (const heading of ["Ticklers requiring action", "Next actions by contact", "Waiting actions by contact", "Future actions by contact"]) {
  t(heading + " has no quick-add", byHeading.get(heading)?.length, 0);
}
let parameters;
w.addEventListener("tm-modal", event => { parameters = event.paramObject; return false; });
for (const [heading, type, status, complete] of [
  ["Next actions", "action", "next", "false"],
  ["Waiting actions", "action", "waiting", "false"],
  ["Future actions", "action", "future", "false"],
  ["Active projects", "project", "active", "false"],
  ["Future projects", "project", "future", "false"],
  ["Completed actions", "action", "next", "true"],
  ["Completed projects", "project", "active", "true"]
]) {
  const buttons = byHeading.get(heading);
  if (!t(heading + " has one quick-add", buttons?.length, 1)) continue;
  parameters = undefined;
  const button = findButton(w, buttons[0]);
  button.invokeActions(button, { type: "click" });
  t(heading + " opens the modal with matching defaults", [parameters?.["gsd-type"], parameters?.["gsd-status"], parameters?.["gsd-complete"]], [type, status, complete]);
  if (complete === "true" && parameters) {
    const title = `Dashboard quick-add example ${type}`;
    wiki.addTiddler({ title: draftTitle, "hgsd-title": title });
    const modal = render(modalTitle, { variables: { ...parameters, currentTiddler: state } });
    const create = findCreate(modal.w);
    create.invokeActionString("<<hgsd-modal-submit>>", create, { type: "click" });
    const fields = wiki.getTiddler(title)?.fields;
    t(heading + " creates an item already completed", [fields?.gsd_complete, fields?.gsd_status], [complete, status]);
  }
}
for (const page of ["GSD/Action dashboard", "GSD/Project dashboard", "GSD/Actions waiting", "GSD/Actions completed", "GSD/Projects completed"]) {
  const pageRender = renderPage(page);
  t(page + " retains its lists without quick-add buttons", [findByClass(pageRender.c, "gsd-list-heading").length > 0, quickAdds(pageRender.c).length], [true, 0]);
}
finish("DASHBOARD NEW BUTTONS");
