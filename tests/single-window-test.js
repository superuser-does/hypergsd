"use strict";

const { boot, textOf, findByClass, t, finish } = require("./lib/harness");
const templateTitle = "$:/plugins/yan/hypergsd/ui/window-template";

for (const fixture of ["fixture-wiki", "fixture-absent"]) {
  const { wiki, doc, $tw } = boot(fixture);
  const add = (title, fields) => wiki.addTiddler({ title, text: "", ...fields });
  const hasContexts = wiki.isShadowTiddler("GSD/Contexts");
  const hasContacts = wiki.isShadowTiddler("GSD/Contacts");
  const hasReferences = wiki.isShadowTiddler("GSD/References");
  const project = "Window project", action = "Window action", contact = "Window contact", reference = "Window reference";
  const context = "Window context", notes = "Project body example";
  add(project, { text: notes, tags: ["$:/GSD/Project"], gsd_status: "active", gsd_complete: "false" });
  if (hasContacts) add(contact, { tags: ["$:/GSD/Contact"] });
  if (hasReferences) add(reference, { tags: ["$:/GSD/Reference"], gsd_project: project });
  if (hasContexts) add(context, { tags: ["GSD/Contexts"] });
  add(action, { tags: ["$:/GSD/Action", ...(hasContexts ? [context] : [])], gsd_project: project, gsd_status: "next", gsd_complete: "false" });
  // Use the real template without the harness's story imports.
  const template = wiki.parseTiddler(templateTitle);
  function render(title) {
    const body = doc.createElement("div");
    const widget = wiki.makeWidget(template, {
      document: doc, parentWidget: $tw.rootWidget,
      variables: { currentTiddler: title, "tv-window-id": title }
    });
    widget.render(body, null);
    return { body, widget, get text() { return textOf(body); } };
  }
  const dashboards = wiki.filterTiddlers("[all[shadows]prefix[GSD/]]");
  t(fixture + " includes the dashboard", dashboards.includes("GSD/Dashboard"), true);
  for (const title of dashboards) {
    const view = render(title);
    t(title + " resolves widgets", view.text.match(/Undefined widget '[^']+'/g) || [], []);
    if (["GSD/Dashboard", "GSD/Contacts", "GSD/References"].includes(title)) {
      t(title + " renders quick-add buttons", findByClass(view.body, "gsd-list-new-button").length > 0, true);
      t(title + " renders a row", view.text.includes({ "GSD/Dashboard": action, "GSD/Contacts": contact, "GSD/References": reference }[title]), true);
    }
  }
  if (hasContexts) t("Context contribution renders without a placement member", render(context).text.includes(action), true);
  const view = render(project);
  t("Project panel appears once", findByClass(view.body, "hgsd-panel-fieldset").length, 1);
  t("Project notes appear once", view.text.split(notes).length - 1, 1);
  t("Child is initially in the next actions list", view.text.indexOf(action) > view.text.indexOf("Next actions") && view.text.indexOf(action) < view.text.indexOf("Waiting actions"), true);
  wiki.setText(action, "gsd_status", null, "waiting");
  view.widget.refresh({ [action]: { modified: true } });
  t("Child moves to the waiting list in the existing window", view.text.includes(action) && view.text.indexOf(action) > view.text.indexOf("Waiting actions"), true);
  const placement = "$:/config/hypergsd/ViewPlacement/Project";
  add(placement, { text: "top" });
  view.widget.refresh({ [placement]: { modified: true } });
  t("Placement setting moves the project lists above the body", view.text.includes(action) && view.text.indexOf(action) < view.text.indexOf(notes), true);
  add("External body filter", { tags: ["$:/tags/ViewTemplateBodyFilter"], "list-before": "", text: "[tag[$:/GSD/Project]then[External body]]" });
  add("External body", { text: "Custom renderer output" });
  const custom = render(project);
  t("External body renderer still wins the cascade", custom.text.includes("Custom renderer output") && !custom.text.includes(notes), true);
  t("Custom body keeps the project panel", findByClass(custom.body, "hgsd-panel-fieldset").length, 1);
  add("External view definition", { tags: ["$:/tags/Global/View"], text: "\\procedure window.scope() View default" });
  add("External body definition", { tags: ["$:/tags/Global/View/Body"], text: "\\procedure window.scope() Body override" });
  add("Ordinary tiddler", { text: "<<window.scope>>" });
  t("Body definitions keep precedence", render("Ordinary tiddler").text, "Body override");
  add("Custom dashboard", { text: '<$hgsd.list list-heading="Custom actions" list-filter="[tag[$:/GSD/Action]]" />' });
  t("User lists need no registration", render("Custom dashboard").text.includes(action), true);

  const startup = $tw.modules.execute("$:/plugins/yan/hypergsd/modules/startup/window.js");
  startup.startup();
  let received;
  $tw.rootWidget.addEventListener("tm-open-window", event => { received = event.paramObject; });
  $tw.rootWidget.dispatchEvent({ type: "tm-open-window", param: project });
  t("Default window gets the HyperGSD template", received.template, templateTitle);
  const parameters = { windowID: "custom id", width: "800" };
  $tw.rootWidget.dispatchEvent({ type: "tm-open-window", param: project, paramObject: parameters });
  t("Window geometry and ID survive", received, { ...parameters, template: templateTitle });
  t("Caller parameters are untouched", parameters, { windowID: "custom id", width: "800" });
  const explicit = { windowID: "custom id", template: "External window template" };
  $tw.rootWidget.dispatchEvent({ type: "tm-open-window", param: project, paramObject: explicit });
  t("An explicit window template is untouched", received === explicit, true);
}
finish("Single-tiddler windows");
