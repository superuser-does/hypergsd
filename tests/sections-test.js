// Unified dual-context sections (ui/attributes): one tiddler, both tag list
// tags; chassis-provided section-target/section-type/section-mode. Covers the
// status branch pair, pick-field-over-target (panel immediate vs modal draft),
// tag list/column wiring, and the new-button suppression in modal mode.
const $tw = require("/home/yan/tiddlywiki/tw5source/boot/boot.js").TiddlyWiki();
$tw.boot.suppressBoot = true; $tw.boot.argv = [__dirname + "/fixture-wiki"]; $tw.boot.startup();
global.$tw = $tw;
const fd = require("/home/yan/tiddlywiki/tw5source/core/modules/utils/fakedom.js");
const wiki = $tw.wiki, doc = fd.fakeDocument;
const G = '<$importvariables filter="[[\$:/core/ui/PageMacros]] [all[shadows+tiddlers]tag[\$:/tags/Macro]!is[draft]] [all[shadows+tiddlers]tag[\$:/tags/Global]!is[draft]] [all[shadows+tiddlers]tag[\$:/tags/Global/View]!is[draft]]">';

wiki.addTiddler({title: "Host action", tags: ["$:/GSD/Action"], gsd_status: "waiting", gsd_complete: "false"});
wiki.addTiddler({title: "Done action", tags: ["$:/GSD/Action"], gsd_status: "next", gsd_complete: "true"});
wiki.addTiddler({title: "Host project", tags: ["$:/GSD/Project"], gsd_status: "active", gsd_complete: "false"});
wiki.addTiddler({title: "Some project", tags: ["$:/GSD/Project"], gsd_status: "active", gsd_complete: "false"});

let fails = 0;
const t = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " got:" + JSON.stringify(got))); };

const panelCtx = (src, host) => `<$tiddler tiddler="${host}"><$let section-target="${host}" section-mode="panel" section-status-target="${host}" section-type={{{ [is[current]tag[$:/GSD/Action]then[action]else[project]] }}}>${src}</$let></$tiddler>`;
const modalCtx = (src, type, temp, state, gsdStatus) => `<$let section-target="${temp}" section-type="${type}" section-mode="modal" section-status-target="${state}" new-data-title="${temp}" new-state="${state}" current-type="${type}" gsd-status="${gsdStatus || "next"}" gsd-project="">${src}</$let>`;
const render = (inner, imports) => {
  const parser = wiki.parseText("text/vnd.tiddlywiki", G + "\n\n" + inner + "\n\n</$importvariables>");
  const w = wiki.makeWidget(parser, {document: doc, parentWidget: $tw.rootWidget});
  const c = doc.createElement("div"); w.render(c);
  return {c, w};
};
const buttonWidgets = w => { const out = []; (function f(n){ if(!n||typeof n!=="object") return; if(Array.isArray(n)) return n.forEach(f);
  if(n.parseTreeNode && n.parseTreeNode.tag === "$button") { out.push(n); return; } (n.children||[]).forEach(f); })(w.children); return out; };
const txt = c => { let s = ""; (function f(n){ if(!n||typeof n!=="object") return; if(Array.isArray(n)) return n.forEach(f);
  if(n.isTiddlyWikiFakeDom) return (n.children||[]).forEach(f); s += (n.textContent||""); })(c); return s; };
const hasStatusRadio = c => /<input[^>]*data-status=/.test(c.innerHTML);
const buttons = c => { const out = []; (function f(n){ if(!n||typeof n!=="object") return; if(Array.isArray(n)) return n.forEach(f);
  if(n.isTiddlyWikiFakeDom) { if(n.tag === "button") out.push((n.textContent || "").replace(/\s+/g, " ").trim()); (n.children||[]).forEach(f); } })(c); return out; };
const findButton = (c, label) => { let hit = null; (function f(n){ if(hit||!n||typeof n!=="object") return; if(Array.isArray(n)) return n.forEach(f);
  if(n.isTiddlyWikiFakeDom) { if(n.tag === "button" && (n.textContent || "").indexOf(label) !== -1) { hit = n; return; } (n.children||[]).forEach(f); } })(c); return hit; };
const fireActions = n => { n.invokeActions(n, {type: "click"}); };
const L = t => ((wiki.getTiddlerText(t) || "").replace(/\s+/g, " ").trim());

// tag list wiring: dual tags + dual groups, lists re-pointed
t("status: dual tag-list membership", [
  wiki.filterTiddlers("[[$:/tags/hypergsd/PanelTemplate]] :and[tagging[]]").includes("$:/plugins/yan/hypergsd/ui/attributes/status"),
  wiki.filterTiddlers("[[$:/tags/hypergsd/ModalTemplate]] :and[tagging[]]").includes("$:/plugins/yan/hypergsd/ui/attributes/status")], [true, true]);
t("project/contact: dual membership; panel project Portion/2, contact Portion/3; modal unchanged", [
  wiki.filterTiddlers("[[$:/tags/hypergsd/PanelTemplate/Portion/2]] :and[tagging[]]").includes("$:/plugins/yan/hypergsd/ui/attributes/project"),
  wiki.filterTiddlers("[[$:/tags/hypergsd/ModalTemplate/Portion/1]] :and[tagging[]]").includes("$:/plugins/yan/hypergsd/ui/attributes/project"),
  wiki.filterTiddlers("[[$:/tags/hypergsd/PanelTemplate/Portion/3]] :and[tagging[]]").includes("$:/plugins/yan/hypergsd-contacts/ui/attributes/contact"),
  wiki.filterTiddlers("[[$:/tags/hypergsd/ModalTemplate/Portion/2]] :and[tagging[]]").includes("$:/plugins/yan/hypergsd-contacts/ui/attributes/contact")], [true, true, true, true]);
t("no stale panel/modal titles pinned in either list",
  wiki.filterTiddlers("[[$:/tags/hypergsd/PanelTemplate]] :and[tagging[]], [[$:/tags/hypergsd/ModalTemplate]] :and[tagging[]]")
    .filter(x => /\/ui\/(panel|modal)\/(status|project)$/.test(x) || /Contacts\/ui\/(panel|modal)\/contact$/.test(x)).length, 0);

// status: panel branch
const stPanelR = render(panelCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/status" $mode="block" />', "Host action"));
t("status panel: action uses the named focusgroup, not radios",
  [/aria-label="Status:"[^>]*focusgroup="toolbar wrap"[^>]*role="group"/.test(stPanelR.c.innerHTML), hasStatusRadio(stPanelR.c)], [true, false]);
t("status panel: complete action renders nothing",
  txt(render(panelCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/status" $mode="block" />', "Done action")).c), "");
const stProjR = render(panelCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/status" $mode="block" />', "Host project"));
const statusButtons = w => buttonWidgets(w).filter(button => button.getAttribute("class").startsWith("view-status "));
const statusButtonStates = w => statusButtons(w).map(button => {
  const node = button.domNodes[0];
  return [node.attributes.class, node.attributes["aria-pressed"], txt(node)];
});
t("status panel: project buttons with Active pressed", statusButtonStates(stProjR.w),
  [["view-status project-active", "true", "active"], ["view-status project-future", "false", "future"]]);
const statusChoices = ({w}) => statusButtonStates(w).map(([, pressed, label]) => `${pressed === "true" ? "[x]" : "[ ]"}${label}`);
t("status panel: no radios in the live project status picker", hasStatusRadio(stProjR.c), false);
t("status panel: action pills with Waiting pressed", statusButtonStates(stPanelR.w),
  [["view-status action-next", "false", "next"], ["view-status action-waiting", "true", "waiting"], ["view-status action-future", "false", "future"]]);

// regression guard (2026-09-12 panel typed every host "action"): the REAL view-body section-type derivation must yield the host's own type — an :and[list[]] operand replaces the accumulator wholesale (list[] ignores its input), so the simplified panelCtx above cannot be the only project-panel coverage
const viewBodyText = require("fs").readFileSync(__dirname + "/../plugins/hypergsd/ui/ViewTemplate/view-body.tid", "utf8").replace(/^[\s\S]*?\\whitespace trim\n/, "");
const realPanel = host => render('<$tiddler tiddler="' + host + '">' + viewBodyText + "</$tiddler>");
const realProjectPanel = realPanel("Host project");
t("status panel: real view-body types the host (project buttons)", statusButtonStates(realProjectPanel.w),
  [["view-status project-active", "true", "active"], ["view-status project-future", "false", "future"]]);
t("status panel: real view-body types the host (action buttons)", statusChoices(realPanel("Host action")),
  ["[ ]next", "[x]waiting", "[ ]future"]);
const [activeButton, futureButton] = statusButtons(realProjectPanel.w);
const projectChangeCount = wiki.getChangeCount("Host project");
if (activeButton) fireActions(activeButton);
t("status panel: activating Active again does not write", wiki.getChangeCount("Host project"), projectChangeCount);
if (futureButton) fireActions(futureButton);
t("status panel: activating Future writes the project status", wiki.getTiddler("Host project").fields.gsd_status, "future");
realProjectPanel.w.refresh({"Host project": {modified: true}});
t("status panel: the refreshed project marks Future pressed", statusButtonStates(realProjectPanel.w),
  [["view-status project-active", "false", "active"], ["view-status project-future", "true", "future"]]);
wiki.setText("Host project", "gsd_status", undefined, "active");

// status: modal branch (cascade — per-type memory beats inherited default)
wiki.addTiddler({title: "$:/temp/sec-state", "hgsd-type": "action", gsd_action_status: "future"});
const stModalR = render(modalCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/status" $mode="block" />', "action", "$:/temp/sec-temp", "$:/temp/sec-state"));
t("status modal: per-type memory (future) beats inherited default", statusChoices(stModalR), ["[ ]next", "[ ]waiting", "[x]future"]);
wiki.deleteTiddler("$:/temp/sec-state");
const stModal2R = render(modalCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/status" $mode="block" />', "action", "$:/temp/sec-temp", "$:/temp/sec-state"));
t("status modal: inherited valid status used when no memory", statusChoices(stModal2R), ["[x]next", "[ ]waiting", "[ ]future"]);
const stModal3R = render(modalCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/status" $mode="block" />', "project", "$:/temp/sec-temp", "$:/temp/sec-state"));
t("status modal: invalid inherited status falls to type default (active)", statusChoices(stModal3R), ["[x]active", "[ ]future"]);

// project: panel branch — pick-field State 1 (empty field) + immediate save
wiki.addTiddler({title: "$:/temp/hypergsd/add-project-Host action", "hgsd-pick": "Some project"});
const prPanelR = render(panelCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/project" $mode="block" />', "Host action"));
const saveBtn = findButton(prPanelR.c, L("$:/language/Buttons/Save/Caption"));
t("project panel: save button present (State 1, empty field)", !!saveBtn, true);
if (saveBtn) fireActions(buttonWidgets(prPanelR.w)[0]);
t("project panel: save writes the HOST immediately",
  wiki.getTiddler("Host action").fields.gsd_project, "Some project");

// label association: the empty state's caption names the pick input ($edit-text passes no id, so a wrapping label is the only pairing); the set state must NOT wrap — its first labelable element is the clear ✕, so a label would forward caption clicks to it
const labelWithInput = (c, caption) => { let hit = false; (function f(n){ if(hit||!n||typeof n!=="object") return; if(Array.isArray(n)) return n.forEach(f);
  if(n.isTiddlyWikiFakeDom && n.tag === "label") { const hasCap = (n.textContent||"").indexOf(caption) !== -1; let hasInput = false;
    (function g(m){ if(hasInput||!m||typeof m!=="object") return; if(Array.isArray(m)) return m.forEach(g); if(m.isTiddlyWikiFakeDom && m.tag === "input" && m.attributes && m.attributes.type === "text") hasInput = true; (m.children||[]).forEach(g); })(n);
    if(hasCap && hasInput) { hit = true; return; } } (n.children||[]).forEach(f); })(c); return hit; };
const anyLabel = c => { let hit = false; (function f(n){ if(hit||!n||typeof n!=="object") return; if(Array.isArray(n)) return n.forEach(f); if(n.isTiddlyWikiFakeDom && n.tag === "label") { hit = true; return; } (n.children||[]).forEach(f); })(c); return hit; };
const buttonInsideLabel = (c, cls) => { let hit = false; (function f(n, inLabel){ if(hit||!n||typeof n!=="object") return; if(Array.isArray(n)) return n.forEach(n2 => f(n2, inLabel));
  if(n.isTiddlyWikiFakeDom) { const isLabel = n.tag === "label"; const isBtn = n.tag === "button" && n.attributes && (n.attributes.class||"").indexOf(cls) !== -1; if(isBtn && inLabel) { hit = true; return; } (n.children||[]).forEach(ch => f(ch, inLabel || isLabel)); } })(c, false); return hit; };
t("project panel: empty state wraps caption + pick input in a label", labelWithInput(prPanelR.c, L("$:/language/hypergsd/Sections/Project/OfLabel")), true);
const prSetR = render(panelCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/project" $mode="block" />', "Host action"));
t("project panel: set state renders no label element at all", anyLabel(prSetR.c), false);
t("project panel: set state's clear button sits outside any label", buttonInsideLabel(prSetR.c, "hgsd-clear-button"), false);

// project: modal branch — pick-field over the temp, new-button suppressed
wiki.deleteTiddler("$:/temp/hypergsd/add-project-Host action");
wiki.addTiddler({title: "$:/temp/hypergsd/creation/data"});
const prModalR = render(modalCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/project" $mode="block" />', "action", "$:/temp/hypergsd/creation/data", "$:/temp/sec-state"));
t("project modal: no plain new-button (suppressed), no create button (blank pick)",
  buttons(prModalR.c).filter(b => /new project|create/.test(b)).length, 0);
wiki.addTiddler({title: "$:/temp/hypergsd/add-project-$:/temp/hypergsd/creation/data", "hgsd-pick": "Nowhere"});
const prModal2R = render(modalCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/project" $mode="block" />', "action", "$:/temp/hypergsd/creation/data", "$:/temp/sec-state"));
t("project modal: typed non-existent pick offers create-and-add",
  buttons(prModal2R.c).some(b => b.indexOf("create") !== -1 && b.indexOf("Nowhere") !== -1), true);
wiki.deleteTiddler("$:/temp/hypergsd/add-project-$:/temp/hypergsd/creation/data");
wiki.addTiddler({title: "$:/temp/hypergsd/add-project-$:/temp/hypergsd/creation/data", "hgsd-pick": "Some project"});
const prModal3R = render(modalCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/project" $mode="block" />', "action", "$:/temp/hypergsd/creation/data", "$:/temp/sec-state"));
const saveBtn2 = findButton(prModal3R.c, L("$:/language/Buttons/Save/Caption"));
if (saveBtn2) fireActions(buttonWidgets(prModal3R.w)[0]);
t("project modal: save writes the DATA TEMP (drafting, not the host)",
  wiki.getTiddler("$:/temp/hypergsd/creation/data").fields.gsd_project, "Some project");
t("project modal: host action untouched by modal drafting",
  wiki.getTiddler("Host action").fields.gsd_project, "Some project");

// refresh whitelist: the modal chassis must wake on every picker draft (one plain
// add- prefix run, FIRST — the modal's mask makes suffix scoping unnecessary), and
// never carry a run-level :and (it replaces the accumulated output; a second scoped
// chain mid-list starves the earlier runs — the create-buttons-after-outside-click regression)
(() => {
  const src = (wiki.getTiddler("$:/plugins/yan/hypergsd/ui/new-gsd-modal") || {fields: {}}).fields.text || "";
  const wl = (src.match(/<\$refresh subfilter="([^"]+)"/) || [])[1] || "";
  t("modal whitelist: plain add- run FIRST, no run-level :and (the accumulator trap)",
    [wl.indexOf("[prefix[$:/temp/hypergsd/add-]]") === 0,
     wl.indexOf(":and[") === -1],
    [true, true]);
})();

// seeded inheritance: new-button's gsd_contact seeding drives display + submit target
wiki.deleteTiddler("$:/temp/hypergsd/creation/data");
wiki.addTiddler({title: "$:/temp/hypergsd/creation/data", gsd_contact: "Ana"});
const ctModalR = render(modalCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd-contacts/ui/attributes/contact" $mode="block" />', "action", "$:/temp/hypergsd/creation/data", "$:/temp/sec-state"));
t("contact modal: seeded contact shows as the current value (link state)",
  /Ana/.test(txt(ctModalR.c)) && buttons(ctModalR.c).some(x => x.indexOf(L("$:/language/hypergsd/Widgets/Change")) !== -1), true);

// Activate the actual status buttons for draft and live writes.
{
  wiki.deleteTiddler("$:/temp/sec-state");
  wiki.addTiddler({title: "$:/temp/hypergsd/creation/state", "hgsd-type": "action"});
  const section = '<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/status" $mode="block" />';
  const modal = render(modalCtx(section, "action", "$:/temp/sec-temp", "$:/temp/hypergsd/creation/state"));
  t("status modal: no status radios", hasStatusRadio(modal.c), false);
  const future = statusButtons(modal.w).find(button => txt(button.domNodes[0]) === "future");
  if (future) fireActions(future);
  t("click merge: gsd_status + per-type memory land on the state temp",
    [wiki.getTiddler("$:/temp/hypergsd/creation/state").fields.gsd_status, wiki.getTiddler("$:/temp/hypergsd/creation/state").fields.gsd_action_status],
    ["future", "future"]);
  // per-type write guard: a REAL tiddler gets gsd_status but never the memory field
  const panel = render(panelCtx(section, "Host action"));
  const next = statusButtons(panel.w).find(button => txt(button.domNodes[0]) === "next");
  if (next) fireActions(next);
  t("click merge: real tiddler gets gsd_status only (no memory field)",
    [wiki.getTiddler("Host action").fields.gsd_status, wiki.getTiddler("Host action").fields.gsd_action_status],
    ["next", undefined]);
}

// type-switch memory: both per-type fields set — each type's render remembers its own
{
  wiki.deleteTiddler("$:/temp/sec-state");
  wiki.addTiddler({title: "$:/temp/sec-state", "hgsd-type": "action", gsd_action_status: "waiting", gsd_project_status: "active"});
  const sec = '<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/status" $mode="block" />';
  const asAction = statusChoices(render(modalCtx(sec, "action", "$:/temp/sec-temp", "$:/temp/sec-state")));
  const asProject = statusChoices(render(modalCtx(sec, "project", "$:/temp/sec-temp", "$:/temp/sec-state")));
  t("type-switch memory: action shows waiting, project shows active", [asAction, asProject],
    [["[ ]next", "[x]waiting", "[ ]future"], ["[x]active", "[ ]future"]]);
  wiki.deleteTiddler("$:/temp/sec-state");
}

// panel layout: orientation is ONE transcluded display value — groups are
// flex boxes by default (absent setting); horizontal flattens them via
// display:contents so all sections share .hgsd-capture's wrapping flow
{
  const ss = () => txt(render('{{||$:/plugins/yan/hypergsd/ui/stylesheet/sections}}').c);
  t("stylesheet: absent setting keeps groups as flex boxes", /display:\s*contents\s*;/.test(ss()), false);
  wiki.addTiddler({title: "$:/config/hypergsd/section-layout", text: "horizontal"});
  t("stylesheet: horizontal flattens groups (display: contents)", /display:\s*contents\s*;/.test(ss()), true);
  wiki.deleteTiddler("$:/config/hypergsd/section-layout");
}

// status vocabulary: hardcoded in modules/status-sets — the tag's
// statuses field is inert; replacement happens by shadowing the whole
// status-sets tiddler (same title, same Global tag, same function names,
// label/glyph procedures re-shipped)
{
  wiki.addTiddler({title: "$:/GSD/Action", tags: ["$:/tags/hypergsd/Types"], "hgsd-type": "action", statuses: "next waiting future someday", "default-status": "next"});
  t("tag list statuses field is inert (vocabulary is hardcoded)",
    statusChoices(realPanel("Host action")),
    ["[x]next", "[ ]waiting", "[ ]future"]);
  wiki.deleteTiddler("$:/GSD/Action");
  wiki.addTiddler({title: "$:/plugins/yan/hypergsd/modules/status-sets", tags: ["$:/tags/Global"], text:
`\\function hgsd-status-set(type) [<type>match[action]then[next waiting future someday]split[ ]] [<type>match[project]then[active future]split[ ]]
\\function hgsd-status-default(type) [<type>match[action]then[next]] [<type>match[project]then[active]]

\\procedure hgsd-status-label(status)
<%if [[$:/language/hypergsd/Capturing/Status/]addsuffix<status>get[text]] %><$text text={{{ [[$:/language/hypergsd/Capturing/Status/]addsuffix<status>get[text]] }}}/><%else%><$text text=<<status>>/><%endif%>
\\end

\\procedure hgsd-row-glyph(status)
<%if [[$:/language/hypergsd/Lists/Row/]addsuffix<status>get[text]] %><$text text={{{ [[$:/language/hypergsd/Lists/Row/]addsuffix<status>get[text]] }}}/><%else%><$text text={{{ [<status>split[]first[]] }}}/><%endif%>
\\end`});
  t("status-sets shadow override: fourth pill on panel",
    statusChoices(realPanel("Host action")),
    ["[x]next", "[ ]waiting", "[ ]future", "[ ]someday"]);
  const m = render(modalCtx('<$transclude $tiddler="$:/plugins/yan/hypergsd/ui/attributes/status" $mode="block" />', "action", "$:/temp/sec-temp", "$:/temp/sec-state2", "someday"));
  t("status-sets shadow override: inherited validates in modal cascade",
    statusChoices(m), ["[ ]next", "[ ]waiting", "[ ]future", "[x]someday"]);
  t("status-sets shadow override: label falls back to the word",
    txt(m.c).includes("someday"), true);
  const ssText = txt(render('{{||$:/plugins/yan/hypergsd/ui/stylesheet/pills}}').c);
  t("status-sets shadow override: generated colour rule (fallback, no key)",
    [/\.action-someday \{/.test(ssText), /\.action-next \{/.test(ssText), ssText.indexOf("Filter error") === -1], [true, true, true]);
  wiki.deleteTiddler("$:/plugins/yan/hypergsd/modules/status-sets");
  t("override removed: shipped three pills again",
    statusChoices(realPanel("Host action")),
    ["[x]next", "[ ]waiting", "[ ]future"]);
  t("empty-set type (reference) renders no pills",
    statusChoices(render('<$transclude $variable="hgsd-status-buttons" target-tiddler="X" current-type="reference" />')), []);
}

// view-body's own section-type resolution (tag list intersection) drives
// every dual-context section — assert the status group actually renders
// through the chassis (a broken filter here silently drops ALL attribute
// sections; the sections above bypass view-body via panelCtx)
{
  const r = render('<$tiddler tiddler="Host action"><$transclude $tiddler="$:/plugins/yan/hypergsd/ui/ViewTemplate/view-body" $mode="block" /></$tiddler>');
  const st = (r.c.textContent || "").replace(/\s+/g, " ");
  t("view-body: status group renders via chassis (tag list type resolution)",
    [!(/Filter error/.test(st)), /next/.test(st), /waiting/.test(st)], [true, true, true]);
}

console.log(fails === 0 ? "ALL SECTION CASES PASS" : fails + " FAILURE(S)");
process.exit(fails === 0 ? 0 : 1);