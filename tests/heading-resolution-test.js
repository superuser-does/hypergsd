// List captions supply the public identity without exposing definition titles.
"use strict";
const fs = require("fs");
const path = require("path");
const { boot, makeRender, textOf, findAll, resetFixtures, t, finish } = require("./lib/harness");
const { $tw, wiki, doc } = boot();
const render = makeRender(wiki, doc, $tw);

const headings = root => {
  const out = [];
  findAll(root, n => ((n.attributes || {}).class || "").indexOf("gsd-list-heading") !== -1)
    .forEach(n => out.push(textOf(n).replace(/\s+/g, " ").trim()));
  return out;
};

// Fixtures: a due tickler (positive gsd_complete per the fixture-row rule), a
// project with one next action, and a literal-declaration member.
const past = global.$tw.utils.stringifyDate(new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()) - 5 * 86400000));
wiki.addTiddler({title: "TK due", tags: "$:/GSD/Action", gsd_status: "next", gsd_complete: "false", gsd_tickler_date: past});
wiki.addTiddler({title: "P one", tags: "$:/GSD/Project", gsd_complete: "false", gsd_status: "active"});
wiki.addTiddler({title: "A next", tags: "$:/GSD/Action", gsd_status: "next", gsd_complete: "false", gsd_project: "P one"});
wiki.addTiddler({title: "$:/plugins/yan/hypergsd-ticklers/ui/lists/probe-literal", tags: "$:/tags/hypergsd/Lists/Ticklers",
  caption: "My hardcoded list", "hgsd-type": "action", "hgsd-filter": "[has[gsd_tickler_date]]",
  text: "<$hgsd.list definition=<<thisTiddler>> />"});

// Dashboards: every member resolves its declaration to the shipped heading
// text (the resolved text equals what the old {{...}} transclusions rendered,
// so state keys keep their values).
t("dashboard headings resolved", headings(render("GSD/Dashboard").c),
  ["Ticklers requiring action", "Next actions", "Active projects", "Future actions", "Future projects", "Waiting actions"]);
t("ticklers page headings resolved", headings(render("GSD/Ticklers").c),
  ["Ticklers requiring action", "Upcoming ticklers", "My hardcoded list"]);

// The project view hosts members through its own chassis: same resolution.
const project = render("$:/plugins/yan/hypergsd/ui/ViewTemplate/view-body-project", {variables: {currentTiddler: "P one"}}).c;
t("project view headings resolved", headings(project),
  ["Next actions", "Future actions", "Waiting actions", "References", "Sub-projects"]);

// Direct invocation: a literal declaration needs no language tiddler.
const direct = render("probe", {text:
  '<$hgsd.list list-heading="My direct literal" list-filter="[tag[$:/GSD/Action]has[gsd_tickler_date]]" group-enabled="yes"/>'}).c;
t("direct invocation literal declaration", headings(direct), ["My direct literal"]);

// An invalid caption must not expose the internal language title or produce rows.
resetFixtures(wiki);
wiki.addTiddler({title: "TK due", tags: "$:/GSD/Action", gsd_status: "next", gsd_complete: "false", gsd_tickler_date: past});
wiki.addTiddler({title: "$:/language/hypergsd/Lists/Ticklers/Requiring", text: ""});
const skewed = render("GSD/Dashboard").c;
t("Empty caption text suppresses the list", headings(skewed).length, 5);
t("Empty caption text does not expose the language title", textOf(skewed).includes("$:/language/hypergsd/Lists/Ticklers/Requiring"), false);

// Guard: no filter-error literal anywhere in the renders above (a broken
// derivation would surface as text, not a failure).
resetFixtures(wiki);
t("no filter errors in any render",
  ["GSD/Dashboard", "GSD/Ticklers"].reduce((acc, page) => acc + (textOf(render(page).c).match(/Filter error/g) || []).length, 0), 0);

wiki.deleteTiddler("$:/language/hypergsd/Lists/Ticklers/Requiring");

// Each shipped definition keeps its existing public identity.
const expected = new Map(Object.entries({
  "hypergsd-contacts/ui/lists/contact-completed-action-list": "Completed actions",
  "hypergsd-contacts/ui/lists/contact-filtered-action-list": "Actions by contact",
  "hypergsd-contacts/ui/lists/contact-future-action-list": "Future actions",
  "hypergsd-contacts/ui/lists/contact-list": "Contact list",
  "hypergsd-contacts/ui/lists/contact-next-action-list": "Next actions",
  "hypergsd-contacts/ui/lists/contact-waiting-action-list": "Waiting actions",
  "hypergsd-contacts/ui/lists/future-action-list-by-contact": "Future actions by contact",
  "hypergsd-contacts/ui/lists/next-action-list-by-contact": "Next actions by contact",
  "hypergsd-contacts/ui/lists/waiting-action-list-by-contact": "Waiting actions by contact",
  "hypergsd-contexts/ui/lists/context-future-action-list": "Future actions",
  "hypergsd-contexts/ui/lists/context-next-action-list": "Next actions",
  "hypergsd-contexts/ui/lists/context-project-list": "Projects",
  "hypergsd-contexts/ui/lists/context-waiting-action-list": "Waiting actions",
  "hypergsd-references/ui/lists/references-list": "References",
  "hypergsd-ticklers/ui/lists/old-ticklers-list": "Old ticklers",
  "hypergsd-ticklers/ui/lists/requiring-action-list": "Ticklers requiring action",
  "hypergsd-ticklers/ui/lists/upcoming-list": "Upcoming ticklers",
  "hypergsd/ui/lists/active-project-list": "Active projects",
  "hypergsd/ui/lists/cleanup-actions": "Completed actions",
  "hypergsd/ui/lists/cleanup-projects": "Completed projects",
  "hypergsd/ui/lists/completed-action-list": "Completed actions",
  "hypergsd/ui/lists/completed-project-action-list": "Incomplete actions under completed projects",
  "hypergsd/ui/lists/completed-project-list": "Completed projects",
  "hypergsd/ui/lists/future-action-list": "Future actions",
  "hypergsd/ui/lists/future-project-list": "Future projects",
  "hypergsd/ui/lists/next-action-list": "Next actions",
  "hypergsd/ui/lists/no-next-action": "Projects without next actions",
  "hypergsd/ui/lists/waiting-action-list": "Waiting actions",
  "hypergsd/ui/project-view/completed-actions": "Completed actions",
  "hypergsd/ui/project-view/future-actions": "Future actions",
  "hypergsd/ui/project-view/next-actions": "Next actions",
  "hypergsd/ui/project-view/subprojects": "Sub-projects",
  "hypergsd/ui/project-view/waiting-actions": "Waiting actions"
}));
const actual = new Map();
const root = path.join(__dirname, "..", "plugins");
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { walk(full); continue; }
    if (!entry.name.endsWith(".tid")) continue;
    const source = fs.readFileSync(full, "utf8");
    if (!/<\$hgsd\.list[\s/>]/.test(source)) continue;
    const title = source.match(/^title: (.+)$/m)[1];
    const probe = render(null, {text: '<$text text={{{ [function[hgsd-list-caption],[' + title + ']] }}} />'});
    actual.set(path.relative(root, full).replace(/\.tid$/, ""), textOf(probe.c).trim());
  }
})(root);
t("All shipped members retain their caption identities", Array.from(actual).sort(), Array.from(expected).sort());
const counts = {};
for (const caption of actual.values()) counts[caption] = (counts[caption] || 0) + 1;
t("Distinct public identities", Object.keys(counts).length, 20);
t("Shared caption identities", Object.entries(counts).filter(([, count]) => count > 1).sort(),
  [["Completed actions", 4], ["Completed projects", 2], ["Future actions", 4], ["Next actions", 4], ["Waiting actions", 4]]);
finish("HEADING-RESOLUTION");
