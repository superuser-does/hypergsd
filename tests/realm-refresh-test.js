"use strict";

const {boot, makeRender, findByClass, findByTag, textOf, t, finish} = require("./lib/harness");
const {$tw, wiki, doc} = boot();
const render = makeRender(wiki, doc, $tw);
const selection = "$:/config/hypergsd/filters/realms";
const work = "$:/GSD/Realm/Work";
const home = "$:/GSD/Realm/Home";
const other = "$:/GSD/Realm/Other";
const realmless = "no-realm";
const filter = "[tag[$:/GSD/Action]gsd_status[next]sort[title]]";

function action(title, realms, status = "next") {
  wiki.addTiddler({title, tags: ["$:/GSD/Action", ...realms], gsd_status: status, gsd_complete: "false"});
}
action("Alpha", [home]);
action("Bravo", [work]);
action("Charlie", [work, home]);
action("Delta", []);
action("Echo", [other]);
action("Outside base", [work], "waiting");

wiki.addTiddler({title: "$:/state/popup/pick-test-GSD/Test", text: "(0,0,0,0)"});
const list = render(null, {text: '<$hgsd.list list-heading="Actions" list-filter="' + filter + '" group-state="false"/>'});
const picker = render(null, {text: '<$hgsd.pick id="test" tiddler="Host" field="pick" list-filter="' + filter + '"/>'});

function check(label, expected) {
  t(label + ": list order", findByClass(list.c, "gsd-list-item-title").map(textOf), expected);
  const options = findByTag(picker.c, "button").map(button => button.attributes["data-pick"]).filter(value => value !== undefined);
  t(label + ": picker order", options, expected.slice().sort());
}
function select(label, realms, expected) {
  if (realms === undefined) wiki.deleteTiddler(selection);
  else wiki.addTiddler({title: selection, list: realms});
  const changes = {[selection]: realms === undefined ? {deleted: true} : {modified: true}};
  list.w.refresh(changes);
  picker.w.refresh(changes);
  check(label, expected);
}

const everything = ["Delta", "Alpha", "Bravo", "Charlie", "Echo"];
check("pristine", everything);
select("one realm", [work], ["Bravo", "Charlie"]);
select("one realm with realmless", [home, realmless], ["Delta", "Alpha", "Charlie"]);
select("overlapping realms", [work, home], ["Bravo", "Alpha", "Charlie"]);
select("overlapping realms with realmless", [work, home, realmless], ["Delta", "Bravo", "Alpha", "Charlie"]);
select("realmless only", [realmless], ["Delta"]);
select("nothing", [], []);
select("all except realmless", [home, work, other], ["Alpha", "Bravo", "Charlie", "Echo"]);
select("everything", [home, work, other, realmless], everything);
select("clear selection", [], []);
select("remove selection record", undefined, everything);
finish("REALM REFRESH");
