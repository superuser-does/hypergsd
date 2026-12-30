const { boot, makeRender, findByClass, findByTag, textOf, t, finish } = require("./lib/harness");
const { wiki, doc, $tw } = boot();
const render = makeRender(wiki, doc, $tw);
const dashboard = "GSD/Dashboard";
const modalTitle = "$:/plugins/yan/hypergsd/ui/new-gsd-modal";
const state = "$:/temp/hypergsd/creation/state";
const draftTitle = "$:/temp/hypergsd/creation/title";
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
  wiki.addTiddler({ title: `$:/config/hypergsd/creation/navigate-after/${type}`, text: "no" });
}

const { w, c } = renderPage(dashboard);
const byHeading = buttonsByHeading(c);
for (const heading of ["Ticklers requiring action", "Next actions by contact", "Future actions by contact"]) {
  t(heading + " has no quick-add", byHeading.get(heading)?.length, 0);
}
let parameters;
w.addEventListener("tm-modal", event => { parameters = event.paramObject; return false; });
for (const [heading, type, status, complete] of [
  ["Next actions", "action", "next", "false"],
  ["Waiting actions", "action", "waiting", "false"],
  ["Waiting actions by contact", "action", "waiting", "false"],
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
  if (parameters) {
    const title = `Dashboard quick-add example: ${heading}`;
    wiki.addTiddler({ title: draftTitle, "hgsd-title": title });
    const modal = render(modalTitle, { variables: { ...parameters, currentTiddler: state } });
    const create = findCreate(modal.w);
    const beforeSubmit = $tw.utils.stringifyDate(new Date());
    create.invokeActionString("<<hgsd-modal-submit>>", create, { type: "click" });
    const afterSubmit = $tw.utils.stringifyDate(new Date());
    const fields = wiki.getTiddler(title)?.fields;
    t(heading + " creates an item with matching defaults", [fields?.gsd_complete, fields?.gsd_status], [complete, status]);
    const completionDate = fields?.gsd_comp_date;
    if (complete === "true") {
      t(heading + " stamps the UTC completion date at submit",
        /^\d{17}$/.test(completionDate) && beforeSubmit <= completionDate && completionDate <= afterSubmit, true);
    } else {
      t(heading + " leaves the completion date unset", completionDate, undefined);
    }
  }
}
wiki.addTiddler({ title: "$:/config/hypergsd/Lists/Action/visibility/$:/plugins/yan/hypergsd/ui/lists/future-action-list", text: "show" });
for (const [page, completedType, headings] of [
  ["GSD/Action dashboard", "actions", ["Next actions", "Waiting actions", "Future actions", "Completed actions"]],
  ["GSD/Project dashboard", "projects", ["Active projects", "Future projects", "Completed projects"]],
  ["GSD/Actions completed", null, ["Completed actions"]],
  ["GSD/Projects completed", null, ["Completed projects"]]
]) {
  if (completedType) wiki.addTiddler({ title: `$:/state/hypergsd/show-completed/${completedType}@${page}`, text: "show" });
  const buttons = buttonsByHeading(renderPage(page).c);
  t(page + " offers one quick-add per list heading", [...buttons].map(([heading, items]) => [heading, items.length]).sort(),
    headings.map(heading => [heading, 1]).sort());
}
const noNextAction = buttonsByHeading(renderPage("GSD/Projects without next actions").c);
t("Projects without next actions has no quick-add", noNextAction.get("Projects without next actions")?.length, 0);
finish("DASHBOARD NEW BUTTONS");
