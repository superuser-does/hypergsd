"use strict";

const { boot, makeRender, textOf, t, finish } = require("./lib/harness");
const { wiki, doc, $tw } = boot();
const render = makeRender(wiki, doc, $tw);
const core = "$:/plugins/yan/hypergsd/";
const panel = "$:/tags/hypergsd/PanelTemplate";
const modal = "$:/tags/hypergsd/ModalTemplate";
const members = (tag, portion) => wiki.filterTiddlers("[[" + tag + "]tagging[]tag[" + tag + "/Portion/" + portion + "]]");

t("panel first portion: complete, status, priority", members(panel, 1), [
  core + "ui/panel/complete", core + "ui/attributes/status",
  "$:/plugins/yan/hypergsd-priorities/ui/panel/priority"
]);
t("panel second portion: relationship fields", members(panel, 2), [
  core + "ui/attributes/project",
  core + "ui/panel/prereq", core + "ui/panel/dependants"
]);
t("panel third portion: contact and tickler fields", members(panel, 3), [
  "$:/plugins/yan/hypergsd-contacts/ui/attributes/contact",
  "$:/plugins/yan/hypergsd-ticklers/ui/attributes/tickler",
  "$:/plugins/yan/hypergsd-ticklers/ui/attributes/tickler-repeat"
]);
t("modal first portion: type, status, project, realm", members(modal, 1), [
  core + "ui/modal/type", core + "ui/attributes/status", core + "ui/attributes/project", core + "ui/modal/realm"
]);
t("modal second portion: contact, context, ticklers", members(modal, 2), [
  "$:/plugins/yan/hypergsd-contacts/ui/attributes/contact",
  "$:/plugins/yan/hypergsd-contexts/ui/modal/context",
  "$:/plugins/yan/hypergsd-ticklers/ui/attributes/tickler",
  "$:/plugins/yan/hypergsd-ticklers/ui/attributes/tickler-repeat"
]);
t("panel fourth portion: convert", members(panel, 4), [core + "ui/panel/convert"]);
t("convert remains visible by default", wiki.getTiddlerText("$:/config/hypergsdPanel/visibility/" + core + "ui/panel/convert", "show"), "show");
t("default layout keeps stacked portions", /display:\s*contents\s*;/.test(textOf(render(core + "ui/stylesheet/sections").c)), false);

finish("SECTION LAYOUT");
