# HyperGSD plugin code map

⚠️ This codemap is entirely AI-written and AI-maintained. No part of it has been hand-verified.

This repository develops and hosts the HyperGSD plugin family. `plugins/` carries the
family source (any wiki holding these folders loads them automatically), the
`editions/site/` edition is the showcase/documentation wiki
(`editions/site/tiddlers/` carries the documentation as wiki content).
`npm run serve:site:dev` loads the working plugins directly; `npm run serve:site:release`
uses the highest reachable `vX.Y.Z` tag unless given `-- --tag vX.Y.Z`. Both servers save edits to the same site tiddlers.
`scripts/edition.js` selects one snapshot for both editions in `build:all:release`.
The family is a hard fork of GSD5
(MIT; GSD5 lineage credited in `contributors.tid`). Requires core >= 5.4.0
(uses `\widget`/`\procedure`, `<$eventcatcher>`, `<$messagecatcher>`,
`\whitespace trim`). Everything below is hand-verified against the sources.

Architecture thesis: identity lives in **tags** (`$:/GSD/Action|Project|Contact|Reference`,
`$:/GSD/Realm/<name>`, `GSD/Contexts`), all lists render through a
frozen-refresh (double-gated in the list engine) + delegated-events pipeline, and
every dashboard/list surface is a tag-driven transclusion stack. The main
plugin's only JavaScript is the third-party `refresh.js` widget (111 lines);
the family's only other JS is the tickler check's browser trigger. All other
logic is wikitext.

## 1. Identity

| | |
|---|---|
| Main plugin | `$:/plugins/yan/hypergsd` v0.12.0 (`plugin.info`) — "Get Stuff Done in hypermedia" |
| Sub-plugins | hypergsd-contacts v0.2.2, hypergsd-contexts v0.2.2, hypergsd-priorities v0.1.1, hypergsd-references v0.2.2, hypergsd-ticklers v0.3.1, hypergsd-trashbin v0.2.2 |
| Vendored third-party plugins | kookma/trashbin v1.3.6 and flibbles/relink v2.6.1 as JSON tiddlers in `editions/site/tiddlers/` (loaded by the site wiki; trashbin is a soft dependency of hypergsd-trashbin), euth/drawers v0.1.1 in `editions/plugin-library/thirdparty/` (library-only, never loaded by any wiki) — all three ship through the plugin library, staged into plugin folders by `scripts/stage-plugin-json.js` |
| Author | Yannis Anthymidis (fork); upstream GSD5 by Roma Quintin Hicks et al. |
| License | MIT (`license.tid`, (c) 2023 roma.hicks) |
| Core requirement | >= 5.4.0 |
| Main-plugin content | 235 files + `plugin.info` (217 tid + 17 multids + 1 js) |
| Sub-plugin content | contacts 42 files (33/9/0), contexts 28 (21/6/0), priorities 19 (14/4/0), references 16 (11/4/0), ticklers 34 (29/4/1), trashbin 7 (5/1/0) — tid/multids/js |
| Docs | `readme.tid` is the stub entry point; the API documentation set lives as flat-titled content tiddlers in the site edition's `editions/site/tiddlers/` (tagged `Documentation`/`HyperGSD API`, indexed from `HyperGSD API`) |
| Language | English (en-GB) |

## 2. Code organisation

```
plugins/hypergsd/
├── plugin.info                  plugin manifest (list: readme)
├── readme.tid, license.tid, contributors.tid
├── modules/
│   ├── event-handler.tid        hgsd-handle-click — THE click/change dispatcher
│   │                            (the catchers bind it to $click AND $change:
│   │                            clicks ride the label-forwarded click, whose
│   │                            preventDefault suppresses the change cascade,
│   │                            while arrow-key pill selection fires change
│   │                            without a click) ($:/tags/Global);
│   │                            hgsd-handle-complete-event(item-title) = the
│   │                            completion cluster (warning gate + confirm modal +
│   │                            hgsd-do-complete + the optional story close);
│   │                            hgsd-do-complete(item-title) = the shared completion
│   │                            toggle (fields + dependant promotion); completing
│   │                            gates on the Complete/Warning tag list first;
│   │                            hgsd-close-completed(item-title) = the optional
│   │                            story-river close, three-mode config
│   │                            $:/config/hypergsd/close-on-complete (never/
│   │                            own-page/always — always closes from any origin,
│   │                            own-page only the item's own page; direct
│   │                            $:/StoryList write)
│   ├── type-gate.tid            Global/View \procedure hgsd-type-gate (generic
│   │                            refresh-gate run; View scope — see §3/§6 note)
│   ├── run-after-create.tid     Global \procedure hgsd-run-after-create — the shared
│   │                            AfterCreation hook runner (both creation paths; §5)
│   ├── status-sets.tid          Global \functions hgsd-status-set(type)/
│   │                            hgsd-status-default(type) + \procedures
│   │                            hgsd-status-label/hgsd-row-glyph — the status
│   │                            vocabulary is HARDCODED in the two functions
│   │                            (replacement = shadow the whole tiddler), with
│   │                            lingo-key-or-word label/glyph fallbacks
│   ├── realm-scopes.tid         Global \procedures: scope-list + scoping
│   │                            arithmetic (must stay Global — pick/pick-field
│   │                            reach the modal, where Global/View resolves not)
│   │                            (hgsd-realm-selection/-all, hgsd-scope-include/exclude)
│   ├── create-and-add.tid       Global \procedure family: hgsd-create-and-add
│   │                            (the shared "create «typed» and add" picker
│   │                            button) is a thin shell over
│   │                            hgsd-create-and-add-actions (the creation
│   │                            core — callable from actions strings, every
│   │                            dynamic attribute a {{{ }}} filtered
│   │                            transclusion) plus hgsd-link-created (the
│   │                            ONE kind-mapped contextual write — field/own/item
│   │                            — shared by the core and the AfterCreation
│   │                            panel-link rule so picker and modal paths
│   │                            cannot drift); gate at each caller:
│   │                            [<typed-pick>!match[]] :and[!is[tiddler]];
│   │                            callers: hgsd-new-options (pick-field's two set
│   │                            states and pick-append's kind=own/item forks),
│   │                            the modal's project/contact/context pickers, the
│   │                            contextualise fragment's combined button (first
│   │                            caller relying on the fallback tooltip — the
│   │                            else operand must be the variable title run,
│   │                            never enlist<>, which word-splits the prose
│   │                            sandwich) and
│   │                            hgsd-pick-keyboard-commit (the keyboard fork);
│   │                            target-mode=append maps to the own-kind
│   │                            listops write so list fields (gsd_prerequisites)
│   │                            gain the title rather than being replaced, and
│   │                            new-project passes the host's project through;
│   │                            after the hook the core navigates honouring
│   │                            new-action-navigate / new-project-navigate
│   │                            (every other type stays in place — the modal's
│   │                            type rule, extended to pickers 2026-10-26);
│   │                            label via $slot with English default, tooltip
│   │                            param — i18n hooks; the lingo family branches on
│   │                            close-state: the editing state (a value
│   │                            replacement) reads "create «typed» and change"
│   │                            (CreateChange/*), the empty state and list
│   │                            rows keep "and add" (CreateAdd/*))
│   ├── section-portions.tid     Global \procedure core hgsd-portions-core
│   │                            behind the two thin wrappers
│   │                            hgsd-section-portions (panel + modal chassis)
│   │                            and hgsd-dashboard-portions (every dashboard
│   │                            page is a one-line call; only it carries the
│   │                            refresh gate) — the shared Portion/N +
│   │                            Top/Full band layout engine (see §7);
│   │                            hgsd-transclude-member is the ONE member
│   │                            transclusion point — with fold params it
│   │                            wraps fold-configured sections in a reveal
│   │                            keyed on the tiddler's core fold state
│   │                            ($:/state/folded/<title>; config at
│   │                            $:/config/hypergsdPanel/folded/<member>,
│   │                            default hide; Status/Complete ship show);
│   │                            hgsd-dashboard-portions self-wraps in the
│   │                            same reveal above its gate, so every host
│   │                            (dashboard pages, the project, contact and
│   │                            context views) folds with its tiddler — host
│   │                            gates (view-body-project/-contact/-context)
│   │                            admit the folded prefix
│   ├── view-body-slot.tid       Global/View \procedure hgsd-view-body-slot(side)
│   │                            — the ViewPlacement placement engine behind
│   │                            view-body-top/bottom; carries its own refresh
│   │                            gate (type gate + ViewPlacement tag/prefix runs
│   │                            + the state/config/popup/temp prefixes +
│   │                            deletions, drafts out); scopes panel add temps
│   │                            to the host without filtering out the fragment
│   │                            and placement bodies' declared runs
│   ├── inheritance/             the main plugin's $:/tags/hypergsd/Inheritance
│   │                            members: informal-tags.tid (the caller's
│   │                            non-system, non-type tags flow onto the new item; a blank
│   │                            calling-tiddler inherits nothing) and realm.tid
│   │                            (effective realm + the caller's realm tags,
│   │                            deduped)
│   ├── convert-warnings/        Convert/Warning fragments (see hgsd-convert)
│   ├── complete-warnings/       Complete/Warning members (open-actions,
│   │                            open-children, open-subprojects; tag's list
│   │                            field IS the membership — [list[]], not
│   │                            tagging[]; ambient host-title; output = modal
│   │                            links)
│   └── widgets/                 all hgsd-* (refresh.js is the only JS file)
│       ├── refresh.js           <$refresh> widget (refresh inhibitor; evaluates
│       │                        the subfilter with ITSELF as widget context, so
│       │                        scoped runs — suffix<currentTiddler>, subtraction
│       │                        pairs, match<viewing-title> — resolve at the
│       │                        gate's own host: a null context falls back to the
│       │                        root widget, where those variables are empty and
│       │                        every scope test degenerates into admit-all)
│       ├── hgsd-list.tid        $hgsd.list + hgsd-render-inner + hgsd-item (primary
│       │                        rendering engine; Global/View). VIEW STRIP: grouping,
│       │                        sort and a persistent config home. Strip tag-list
│       │                        members lead the row ($:/tags/hypergsd/Strip, each
│       │                        member bound by hgsd-strip-host = a list heading;
│       │                        they render OUTSIDE the choice gate so member-hosted
│       │                        popups stay live — their state prefixes ride the
│       │                        row gate and chassis gates; shipped member: the
│       │                        Contacts page's filter picker), then the Sort by
│       │                        select ($:/tags/hypergsd/SortBy members:
│       │                        ungrouped options before hgsd-sort-category
│       │                        optgroups; hgsd-sort-filter holds optional suffix
│       │                        runs. Default order adds no runs and its native
│       │                        tooltip includes the raw list-filter), then
│       │                        grouping radios. modules/list-declarations.tid
│       │                        shares hgsd-offered-members with Settings; it derives
│       │                        offered-sort-members and offered-group-members
│       │                        from each family's tag list, visibility settings
│       │                        and exact hgsd-types intersection. The optional
│       │                        organisation-options filter narrows these by
│       │                        hgsd-organisation-key (modules/organisation-options.js,
│       │                        with legacy family key and member title fallbacks).
│       │                        Only offered members can be selected; the core
│       │                        subclasses in widgets/organisation-controls.js
│       │                        display the effective choice without overwriting
│       │                        stale preferences. Empty controls disappear;
│       │                        one-member sort categories retain their headings.
│       │                        Labels are CAPTION-DRIVEN —
│       │                        hgsd-view-label renders the member's caption FIELD
│       │                        via <$tiddler>+field transclusion (get[caption]
│       │                        returns raw {{…}} text; the $tiddler-attr form
│       │                        renders EMPTY in fakedom — the wrapper form is the
│       │                        working one), lingo-key fallback kept for
│       │                        caption-less third parties. Settings → Dashboards
│       │                        carries drag-ordered GroupBy/SortBy lists
│       │                        (hgsd-visibility-list calls over
│       │                        view-option-item-template — the core row whose
│       │                        checkbox is the OFFERED toggle: unticking writes
│       │                        hide under $:/config/hypergsd/<Tag
│       │                        list>/hidden/<member>, withdrawing the member from
│       │                        every strip and picker; view states/defaults
│       │                        naming it fall back via the choice chains,
│       │                        explicit group-members is exempt). The
│       │                        PER-LIST settings pages swap the draggable's item
│       │                        template to ui/components/list-item-template: core
│       │                        row + Portion picker + applicable organisation
│       │                        controls. Each member declares caption and hgsd-type
│       │                        and passes definition=<<thisTiddler>> to the widget.
│       │                        Settings reads the definition but never evaluates
│       │                        its row filters or renders its body.
│       │                        hgsd-list-heading resolves the same key on both
│       │                        surfaces. Settings picks write directly to
│       │                        $:/config/hypergsd/list-default/<heading>.
│       │                        "List default" (value "") clears the field;
│       │                        "None" is a separate grouping choice. A saved
│       │                        unavailable choice displays the fallback without
│       │                        a write. The live chain is instance view state →
│       │                        heading default → invocation default. Lists
│       │                        sharing a heading (completed + cleanup pairs)
│       │                        share storage, not eligibility. Every
│       │                        review-sidebar dashboard list carries
│       │                        group-default/sort-default as tag list TITLES
│       │                        preserving each list's behaviour (action lists
│       │                        grouped by project, completed lists by completion
│       │                        date via the typed completed-desc/-asc SortBy
│       │                        members; the project member is typed
│       │                        action+project+reference). Helpers:
│       │                        hgsd-view-label (lingo+fallback labels for BOTH
│       │                        tag lists) and hgsd-view-relevant (one predicate
│       │                        per visible member, including bare options).
│       │                        Config home:
│       │                        $:/config/hypergsd/list-view/<host>/<heading>
│       │                        with hgsd-group/hgsd-ungrouped/hgsd-sort fields —
│       │                        the config prefix run alone gates every level.
│       │                        Sort applies via the composed-variable
│       │                        rows-filter ([loop-base] [sort-expression] +[join[ ]],
│       │                        passed whole to $list — subfilter does NOT
│       │                        reorder, and macrocalls inside quoted filter
│       │                        attrs are literal). ONE grouped renderer
│       │                        (hgsd-render-grouped) + ONE flat
│       │                        (hgsd-render-flat), fed either by the strip's
│       │                        chosen member or by legacy group-by via the
│       │                        constant subfilter string
│       │                        "[all[current]get<group-by>]" (self-bracketed —
│       │                        subfilter parses the value as a whole filter);
│       │                        group-select="yes" renders a radio strip
│       │                        (leading None = flat) per $:/tags/hypergsd/GroupBy
│       │                        member; members may declare hgsd-types (absent =
│       │                        universal) and the strip offers only dimensions
│       │                        matching the list's types. Grouping and sorting
│       │                        derive them from list-filter's leading registered
│       │                        type tags via modules/list-filter-types.js, even
│       │                        when scoped rows are empty. Unrecognised filter
│       │                        shapes fall back to the visible rows' types.
│       │                        deprecated group-members="<filter>" replaces the
│       │                        grouping set, bypassing all three checks,
│       │                        composing from hgsd-group-default = the
│       │                        GroupBy tag-index enumeration in render order
│       │                        (data-only:
│       │                        hgsd-organisation-key/hgsd-group-filter/optional
│       │                        hgsd-label-filter; label via lingo fallback to
│       │                        the key) + include-ungrouped toggle; per-list
│       │                        state $:/state/hypergsd/list-group/<host>/<heading>.
│       │                        Strip SPACING: the row is a flex container whose
│       │                        gap spaces the controls — the gap guarantees a
│       │                        space after every colon in every locale, so no
│       │                        hug rules, class hooks or spacer entities sit
│       │                        between strip children. The generic branch's
│       │                        :map/:filter expressions MUST live in $list
│       │                        filter attributes — a triple-brace $let attr
│       │                        with a multi-item :map silently evaluates EMPTY;
│       │                        :map:flat for multi-key items; unique[] is
│       │                        required for repeated mapped keys, since
│       │                        neither :and nor + deduplicates its own
│       │                        run's output. The scoped
│       │                        list-group prefix pair is whitelisted in THREE
│       │                        gates (chassis, outer derivation, inner freeze)
│       │                        — miss one and the strip freezes shut live.
│       │                        OUTER DERIVATION GATE: the $let tree computing
│       │                        all-titles + realm scope sits inside its own
│       │                        <$refresh> — without it, every global refresh
│       │                        descent re-evaluated the filters (~0.3ms × items
│       │                        × visible lists per unrelated edit; 285ms→3ms at
│       │                        1000 actions). Whitelist = what the derivation
│       │                        reads: type gate + realm TAG-tiddler prefix +
│       │                        config prefix + [!is[tiddler]] (deletions — see
│       │                        §3). NO input-driven realm-membership run: :and
│       │                        replaces accumulated output, wiping the
│       │                        type-gate run (only one :and chain per filter;
│       │                        suffix runs append).
│       ├── hgsd-new-button.tid  $hgsd.new-button + gsd-select-action; the
│       │                        click actions also stamp the panel-link
│       │                        context (hgsd-link-kind/-field/-type onto
│       │                        $:/temp/gsd-new-state) from the ambient
│       │                        new-kind/new-link-field a pick-row fallback
│       │                        binds — blank for every non-pick caller, the
│       │                        same reset principle as the hgsd-type write
│       ├── hgsd-pick.tid        $hgsd.pick searchable picker (generic group-by,
│       │                        realm scoping; 6 internal procedures — the fifth,
│       │                        hgsd-pick-commit, runs from the select's actions
│       │                        for INSTANT COMMITS: commit-kind
│       │                        field/append/append-to-picked, gated at pick time
│       │                        on the picker-instant-commit setting for the active
│       │                        pointer class (fine defaults on, coarse off — both
│       │                        ui/config shadows; class from core MediaQueryTracker
│       │                        via ui/config/pointer-coarse-tracker writing
│       │                        $:/info/browser/pointer-coarse); the sixth,
│       │                        hgsd-pick-keyboard-commit, is the pick family's
│       │                        keyboard-commit dispatcher (the caller's
│       │                        $keyboard binding, Enter by default): a non-blank
│       │                        pick naming no existing tiddler routes through the
│       │                        creation core (ambient direction playing
│       │                        new-options' kind bit), else commits as the row's
│       │                        own Add/Save button — the existence check
│       │                        evaluates ONLY at keypress (the dispatcher lives
│       │                        inside the keyboard's actions string);
│       │                        every dynamic attribute in both is a {{{ }}}
│       │                        filtered transclusion — macro-style <<param>>
│       │                        attributes never fire inside a procedure called
│       │                        from an actions string. An off setting keeps the
│       │                        Add step; the buttons always remain. Display-
│       │                        neutral: no root wrapper — the handle input is a
│       │                        native inline element carrying hgsd-sizer-select
│       │                        (flex hosts stretch it); the popup's inner
│       │                        dropdown div stays block.
│       ├── hgsd-pick-field.tid  $hgsd.pick-field 3-state field editor widget
│       │                        (both $hgsd.pick invocations pass commit-kind
│       │                        "field" — picking drafts the target directly in
│       │                        the modal and writes it live in the panel; the
│       │                        editing state also commit-clears edit-state-title). label=
│       │                        renders the caption as plain text above the row in
│       │                        every state; the empty state alone wraps its picker
│       │                        in a class-free label (sr-only caption names the
│       │                        input, no sibling button caption trailing it) inside
│       │                        a plain div carrying the hgsd-print-hide-blank hook —
│       │                        the set states need no hook (a set field always
│       │                        renders a link) and no label (their first labelable
│       │                        element is the clear ✕). Both
│       │                        keyboard-commit sites route through
│       │                        hgsd-pick-keyboard-commit (create-if-missing at
│       │                        keypress; the editing state passes edit-state-title as
│       │                        close-state). Affordance matrix: both Save
│       │                        buttons render only for a pick commitable without
│       │                        creation (elseif on the dispatcher's create gate
│       │                        — non-existent picks leave create-and-add as the
│       │                        only commit step), the set state gains an
│       │                        icon-only clear button between the link and
│       │                        change (tooltip core Buttons/Clear/Caption;
│       │                        clear-button="hide" opts out) removing the field
│       │                        and the pick temp together (a cleared field is
│       │                        absent, not empty; the empty state opens with
│       │                        an empty box), and hgsd-new-options dials blank->new /
│       │                        typed-existing->nothing (Add is the step) /
│       │                        typed-new->create-and-add, each declared in row
│       │                        order through one elseif on the create gate —
│       │                        hgsd-new-options (create button, kind-mapped,
│       │                        ungated-by-contract: called inside the gate's
│       │                        then-branch) in the commit slot,
│       │                        hgsd-new-fallback (plain new button, self-gated)
│       │                        last; riding the per-keystroke pick-tiddler-title refresh
│       │                        the create gate always used. Also hosts
│       │                        hgsd-new-options (the kind-mapped create-and-add
│       │                        button, rendered inside the caller's create
│       │                        gate) and hgsd-new-fallback (the self-gated
│       │                        plain new button for a blank box; never renders
│       │                        in a modal host — its own ambient section-mode
│       │                        gate, so modal sections pass nothing), shared by
│       │                        pick-field's two set states and pick-append;
│       │                        new-*/tooltip/caption remain ambient-guarded
│       │                        passthroughs
│       ├── hgsd-pick-append.tid   $hgsd.pick-append one-row list adder — the pick
│       │                        family's list member: direction "own" (picked
│       │                        title appended to target's field) vs "item"
│       │                        (target's title appended to the PICKED tiddler's
│       │                        field); the keyboard commit routes through
│       │                        hgsd-pick-keyboard-commit (create-if-missing fork
│       │                        at keypress), Add (commitable pick only — the
│       │                        elseif create gate) keeps the direct append and
│       │                        the picker's commit-kind stays append/
│       │                        append-to-picked
│       ├── hgsd-toggle.tid      $hgsd.toggle disclosure wrapper (Global/View):
│       │                        children render behind a text/hide-text button
│       │                        pair over the standard reveal idiom; default
│       │                        state $:/state/hypergsd/show-completed/<hosting
│       │                        page> (shared per page — members using the
│       │                        default toggle together; an overriding member
│       │                        keeps the prefix and page-suffix shape the
│       │                        scoped gate runs match), state/state-prefix/
│       │                        class override, unwrap-tag-lists renders children
│       │                        bare (reads the ambient tag-list inherited
│       │                        through the chassis's plain transclusion). The
│       │                        shipped completed lists self-wrap: lazy on
│       │                        Dashboard/Action/Project tag lists, bare on the
│       │                        dedicated Completed pages. \widget gotchas:
│       │                        blocks need an explicit \end, and $(var)$
│       │                        substitution is \define-era only — compute
│       │                        attribute strings via filtered transclusion
│       ├── hgsd-realm-picker.tid $hgsd.realm-picker(state-tiddler) — plain realm
│       │                        select bound to a state tiddler; PUBLIC sub-plugin
│       │                        surface (documented widgets are extension
│       │                        surface); internal caller:
│       │                        ui/sidebar/capture/default-realm
│       └── hgsd-convert.tid     $hgsd.convert (Global/View — panel only;
│                                action→project; every convert
│                                passes <$action-confirm>). Message = base +
│                                $:/tags/hypergsd/Convert/Warning fragments
│                                (modules/convert-warnings/): each carries
│                                `hgsd-warning` (lingo key) + optional `hgsd-conditions`
│                                (filter; ambient host-title; absent = always).
│                                Two enumeration pipelines (:filter runs are
│                                SINGLE runs — no multi-run operands; constructor
│                                runs REPLACE accumulated output, so segments append
│                                via +[addsuffix<segment>]); lines separate with
│                                newline ([[%0A]] + decodeuricomponent — entities
│                                don't decode in filter attrs and op[]] tails break
│                                the scanner, hence the else[newline] guard).
│                                The prereq fragment captures host-title in a
│                                $let first — :filter[] rebinds currentTiddler
│                                to each candidate. title[X] is existence-blind —
│                                gate on presence via [[X]get[title]]
│
│   SUB-PLUGINS (siblings under plugins/, parent-plugin + dependents wired,
│   degrade fully when absent — sidebar entries gate on has[title] of the
│   type-member tiddler): plugins/hypergsd-contacts ships the contact type +
│   all contact surfaces incl. the waiting-by-contact
│   action list (grouped by contact; a $:/tags/hypergsd/Lists/Waiting member
│   — visible in Portion/2 on the Actions waiting page — plus a hidden
│   Dashboard membership), and the Contacts page's multi-contact search:
│   contact-select (ui/components) is a member of the engine's Strip tag
│   list ($:/tags/hypergsd/Strip, bound to the "Actions by contact" heading
│   via hgsd-strip-host) and renders inside that list's view strip ahead of
│   Sort by — its picker's popup/temp prefixes ride the chassis, list
│   derivation and row gates (pick-contact-filter runs); the dropdown click
│   instant-commits through the picker's append kind (the pointer-class
│   picker-instant-commit gates) and, with the applicable setting off, only
│   fills the input — the persistently-visible Add button (the plugin's
│   Lists/ContactFilter/Add string) plus the ((input-accept)) named
│   shortcut commit the append either way to the persistent
│   $:/config/hypergsd/contact-filter/selection tiddler, and the one
│   combined member (contact-filtered-action-list, a Portion/1 claimant:
│   incomplete next/waiting/future with a contact, ALWAYS grouped by
│   contact via the legacy group-by path — no Group-by controls) joins a
│   derived intersect gate into its list-filter — an empty selection
│   drops the gate and shows every contacted action; the roster
│   (contact-list) claims Portion/Full on that page (heading "Contact
│   list"), keeps its own strip controls and carries the shared
│   new-contact-button (ui/components) in its add-button slot — the roster
│   heading's plus opens the new-GSD modal with the contact type, no
│   project/realm pre-fill; the by-contact trio stays in
│   the plugin untagged from the Contact tag list (available-but-hidden on
│   the main Dashboard, titles intact for external references); the Contact
│   tag tiddler ships there too, roster first; the Contacts PAGE renders
│   through the shared hgsd-dashboard-portions chassis — hand-rolled
│   member loops would ignore Portion claims, so portion picks made on the
│   Contact settings tab do nothing there. The Contact link row suffix
│   (ui/list-items/contact-link) is the gsd_contact twin of the core
│   project link (same storyTiddler/current-group suppression,
│   target-title tooltip), and a Convert/Warning fragment ships alongside. Its
│   view template is ENGINE-POWERED: four $hgsd.list blocks tagged
│   $:/tags/hypergsd/Lists/ContactAction (next/waiting/future/completed
│   for the contact) replace hardcoded <$list>s — the GSD5 hook is live,
│   with realm scoping, per-block visibility
│   ($:/config/hypergsd/Lists/ContactAction/visibility/*) and a Settings →
│   Contact page drag tab; rows compose through the shared hgsd-item.
│   plugins/hypergsd-contexts ships the context type; the GSD/Contexts
│   dashboard IS the tag list (tagged $:/tags/hypergsd/Type + hgsd-type:
│   context — the dashboard, the tag and the type anchor are one open
│   GSD/* tiddler; extension tag lists stay $:/tags/hypergsd/*, user-data
│   tag lists are open dashboard tags) member, GSD/Contexts page, context
│   view template (the dashboard chassis over the ContextAction list blocks
│   — next/waiting/future actions plus the Portion/Full projects member —
│   their tag tiddler, visibility multids and Settings tab), modal context
│   section (a multi-pick: $hgsd.pick-append appends into new-state's
│   gsd_context LIST, candidates riding the pick's default realm selection;
│   the append row shares the single-value picker's flex layout with separate
│   controls, and create-and-add labels reuse the list title wrapping rule;
│   picked contexts render as core <<tag>> pills whose × strips the list;
│   the Inheritance rule enlists it at submit), capture
│   default + entry button, and the contextualise Row/Suffix row
│   fragment (ui/list-items/context: contexts-icon toggle opens an inline
│   reveal holding an unmodified $hgsd.pick + the Add button and the shared
│   create-«typed»-and-add button (hgsd-create-and-add, target field tags
│   via the own-kind append) on
│   incomplete action and project rows; the pick temp is deterministic per row title,
│   and through the shared core a typed unknown name creates the tiddler
│   tagged GSD/Contexts (inheriting the row's realm tags) and
│   applies it; the cluster sits outside hgsd-interactive so the
│   eventcatcher leaves its buttons alone — the three chassis gate runs it
│   requires are in Refresh guards below). The three state/temp/popup
│   titles are PER-COPY — contextualise-<row>-<group>-<scope>: group is
│   the ambient current-group from the grouped renderer (empty in flat
│   lists) and scope is the list's listState title stripped of its
│   $:/temp/gsd-list/ prefix (separates copies across list instances;
│   derived above the group loop, so grouped copies share it and differ
│   only by group) — so copies of one row (grouped under several contexts,
│   or rendered in several list instances) never open each other's picker;
│   qualify cannot replace this scheme (its transclusion-chain hash is
│   identical for every row of a list, so a per-row $button setTo writes
│   onto an already-equal shared state — no change event, dead buttons),
│   and a copy that appears when a context is added has no state tiddler,
│   renders closed, and so never scrolls the page (the picker input's
│   focus="yes" only fires on an open copy). All refresh-gate whitelists
│   match these titles by prefix, so the suffixes ride along with no gate
│   edits. Applied contexts render as core tag-pill pills before the icon
│   (transcluded with element-tag=$button + an <$action-navigate> — the
│   macro's internal currentTiddler=tag makes the action a one-liner;
│   tc-tags-wrapper supplies the gaps), the pill for the enclosing view's
│   context suppressed via storyTiddler, the pills gated by
│   $:/config/hypergsd/Contexts/show-contexts (default-absent = show;
│   checkbox on the sub-plugin's "Context page" settings tab in core's
│   ToolbarButtons form — yes/no + default on the widget + label linked to
│   the config tiddler; no whitelist entry needed, the
│   $:/config/hypergsd prefix is in every gate base), plus the context
│   image, its two CSS rules (FIRST sub-plugin stylesheet) and its docs
│   type page (repo wiki content, tagged `Documentation`/`HyperGSD API`,
│   the contacts pattern). Main keeps only inert-when-absent couplings:
│   new-button's inherited-contexts, the modal chassis's context-tag
│   resolution, realm-selection's whitelist tag run, Type.tid's list
│   entry. plugins/hypergsd-ticklers ships ticklers (GSD5-ticklers ported,
│   its severe rollover bug fixed — see the sub-plugin readme): fields
│   gsd_tickler_date + gsd_tickler_repeat_days + gsd_tickler_date_history
│   on actions (dates are 17-digit midnight strings — string-compare
│   orders them, garbage sorts after any date and is never touched; the
│   history field is a chronological list of every date carried — every
│   pick, shift press and automatic roll appends the new date, so the last
│   entry is always the current one). ALL check policy is wikitext
│   (modules/tickler-check.tid, Global procedure: due-day-or-overdue
│   raise — the stored date part (17-char string minus its nine
│   trailing zeros) compared lteq the LOCAL calendar date, incomplete
│   always + completed with a positive repeat interval, once per local
│   day via the $:/temp/hypergsd/Ticklers/AlertDay temp gate; the
│   date field is NEVER
│   deleted (an overdue tickler stays dashboard-visible until handled —
│   no unseen device login can silently consume it); the alert body
│   carries the title link + core-contract Complete checkbox + the
│   Alert-tag list shift members (ui/shift tag list: data-only member
│   tiddlers — days/label/tooltip(+optional class) — rendered by the
│   shared $hgsd.tickler-shift Global widget: panel binds the stored
│   date, alert binds now + binds the widget's after-shift-actions so
│   shifts dismiss), dismissing itself on completion or shift (a
│   toolbar-closed banner re-raises at the next day's first check while
│   its raise condition still holds); then phase-preserving rollover via
│   range/multiply/TIMESTAMP/add/compare chains at any overdue age (no
│   revival pass — completion sticks, the banner is the due-again
│   signal); ALL date arithmetic is core filters (format:date[TIMESTAMP]
│   reads epoch milliseconds, add shifts, format:timestamp canonicalises
│   back to the midnight form — no custom operator); the only JS is a
│   ~15-line browser trigger running the procedure at startup, hourly on
│   the hour, and at local midnight (renders a detached Global-import
│   tree and invokeActions it — trees built by invokeActionString do not
│   execute actions inside a $variable transclude). Date input = the
│   hgsd-date-input procedure (edit-text on a temp, default-reseeded from
│   the canonical field, inputActions canonicalises with the guard in the
│   value filter and appends to the history list — inputActions runs bare
│   action widgets only; an EMPTY event is a total no-op on both writes —
│   browsers emit empty change events without interaction, so nothing
│   destructive hangs off them; removing a date = deleting the field in
│   edit mode). Also: the dual-context date/repeat sections in
│   ui/attributes (the panel's pair are the FIRST Group/2 members; the
│   date section carries the +d/+w/+m/+y shift buttons — panel-only while
│   dated, moving the date 1/7/30/365 days through the same core-filter
│   arithmetic and recording each push on the history list; the repeat
│   hidden until a date exists on the temp/current tiddler), the
│   Row/Suffix row fragment (an always-visible in-place date input
│   in the row's centred flex layout — no popup), the alert body (title
│   link; core-contract Complete checkbox; Alert-tag list shift members
│   through the shared $hgsd.tickler-shift widget, base = now),
│   GSD/Ticklers (a chassis page over the sub-plugin's own
│   $:/tags/hypergsd/Lists/Ticklers tag list — three date-split
│   member lists: requiring-action/upcoming/old-ticklers, the last
│   self-lazily collapsed inside its member; requiring-action claims
│   each page's Portion/Top band, full width above the columns, and
│   joins the main dashboard's Lists/Dashboard tag list pinned first
│   via the empty list-before form — position zero in sortByList's
│   pin pass, ahead of every list-field anchor, so a later-installed
│   sub-plugin tops the dashboard without touching the core tag
│   tiddler; a Settings drag deletes the field and a portion-picker
│   move leaves the band, together handing placement to the user),
│   and lingo in the shared namespaces. The ticklers plugin
│   also ships its own review-sidebar entry (a Portion/7 member of the
│   $:/tags/hypergsd/Review tag list), so core keeps no tickler branch
│   in the sidebar. plugins/hypergsd-references ships the reference type +
│   every reference surface: the $:/GSD/Reference type member, the
│   GSD/References page, the references-list block (the sole
│   $:/tags/hypergsd/Lists/Reference member + its visibility multids and
│   Settings Lists tab), the capture button, the shared
│   hgsd-new-button-reference ($:/tags/Global/View) and the project view's
│   References section — the section lives in ui/ViewTemplate/
│   project-references, transcluded in place by core's view-body-project
│   behind a has[title] gate on the type tiddler (core keeps only the gate
│   + the path; no core hook names a sub-plugin body — the ViewPlacement
│   tag list supplies every placement); rows render through the host
│   project page's ProjectView member list (shared hgsd-item). Also the
│   reference image and lingo in the shared namespaces (its docs type page
│   is repo wiki content, tagged `Documentation`/`HyperGSD API`; no own
│   Settings tab — the view-placement tag list absorbed it into core's
│   Panel and modal tab). References have no status set and never
│   complete; core keeps inert-when-absent reference branches only where
│   they mirror the contact precedent (new-gsd-modal's context
│   suppression, the project picker's section-type gate, body-text-
│   fragment suppression, GroupBy project typing, ViewPlacement
│   membership). plugins/hypergsd-priorities ships the gsd_priority field
│   (A/B/C, absent = not set): modules/priority-sets holds the vocabulary
│   (\function hgsd-priority-rank, the status-sets pattern) AND the shared
│   write \procedure hgsd-priority-set(item-title, priority-value) — the
│   set path for every action-driven surface (the panel's Not set row); the
│   panel's Portion/0 section (ui/panel/
│   priority — the first portion claim below Portion/1) is three raw
│   radios behind the section's OWN eventcatcher (the status-pill
│   architecture: the catcher receives the label-forwarded click, whose
│   preventDefault suppresses the change cascade, plus the $change binding
│   for arrow-key selection, and hgsd-priority-click
│   commits through hgsd-priority-set) inside hairline option blocks, each
│   row carries its letter as a hook class and the stylesheet's generated
│   rules hang the --priority-* custom properties on it (fill / ink / line
│   keys per letter from the colours dictionary — deep red / bright orange /
│   grey-blue, deliberately unlike the pastel status pills; the dot hidden),
│   the selected one filling via :has(input:checked) — text and icons keep the ink in every media, the line ink is the print-only outline; the
│   clear ✕ drops into a reserved end slot on the selected row only
│   (every block carries the slot padding, so widths never change and
│   translated labels cannot collide; its ink rides the same
│   --priority-ink variable — core pins button icons to the page foreground;
│   logical properties throughout, RTL mirrors for free) — a generated-block
│   stylesheet, no JS,
│   no state of its own (the write re-renders the panel through the type
│   gate); the three stops are written out literally (no loop) and the panel
│   decides its own fold response from the host's core fold state
│   ($:/state/folded/<title>, read fresh — the view-body gate admits the
│   prefix): folded, only the selected block stays (checked, ✕ withheld —
│   the folded view reads but does not edit) and a tiddler with no priority
│   folds the section away entirely (an outer gate renders nothing, the
│   chassis collapse guard drops the empty column; the modal's hosts never
│   carry a fold state, so the panel stays open there); plus the SortBy priority member (:sort[get[gsd_priority]
│   else[zz]] — A,B,C, unset last) and the GroupBy priority member
│   (synthetic keys — plain headings from the Name/ language strings;
│   A/B/C alphabetical = High→Low for free; not-set items land in the
│   engine's keyless No group) — both typed action+project; a list-row
│   select (ui/list-items/priority, a Row/Prefix member pinned after
│   the status pills via its own list-after member pin — native $select,
│   the closed box painted by the letter hook class, dropdown options
│   coloured by generated rules straight from the colours dict, Short/
│   language strings with Name/ fallback, commits through
│   hgsd-priority-set); a Settings → HyperGSD → Priorities tab (a native
│   select binding $:/config/hypergsd/priorities/default — None/A/B/C —
│   plus a configuration table — bare letter, fill/ink/line (the core
│   palette-manager inputs on the colours dict), full and short names
│   (edit-text on the Name/ and Short/ language strings; edits create
│   standard lingo overrides); the hgsd-priority-config class keeps its
│   natural width and centres the letter column past core's control-panel
│   table alignment) and an AfterCreation rule (modules/after-create/
│   default-priority: a created item linked to a project inherits its
│   priority, else the configured default; valid A/B/C only, never over
│   an existing value — all reads ride action attributes, invoke-time,
│   because the calling tree renders before the item exists). No
│   whitelist edits anywhere.
│
│   DEFINITION SCOPES: $:/tags/Global = everywhere (the PageTemplate imports
│   GlobalImportFilter at its root — page chrome, sidebar, modals,
│   ControlPanel included). $:/tags/Global/View = ViewTemplate subtree +
│   edit-mode PREVIEW only (core ViewTemplate.tid imports it; the
│   EditTemplate imports NOTHING extra, so edit-mode chrome sees only
│   Global; there is no Global/Page tag). The default core single-tiddler
│   window skips the ViewTemplate imports and siblings. modules/startup/window.js
│   supplies ui/window-template for default tm-open-window requests. It imports
│   the view scope and renders the actual core body plus the HyperGSD family's
│   ViewTemplate contributions in order. Shadow ownership and parent-plugin
│   metadata discover installed sub-plugins; ViewPlacement and the panel/list
│   tags work unchanged, with no additional window registration.
│   Explicit window templates bypass this integration.
│   Staying Global — modal-blocked: hgsd-pick/-pick-field,
│   create-and-add, run-after-create, realm-scopes, status-buttons,
│   event-handler; chrome-blocked: hgsd-new-button (capture sidebar +
│   PageControls), hgsd-realm-picker (sidebar). RULE: a WRAPPER file pulls
│   its transcluded dependencies into its own context — status-buttons.tid
│   must be Global because the modal wrapper renders it inside a modal,
│   where Global/View does not resolve (consumer greps must exclude by
│   exact file, not substring — a filename-prefix filter hides this exact
│   dependency). A fourth sibling, plugins/hypergsd-trashbin, ships ONE
│   Row/Suffix member (ui/list-items/trash) — the alternative to the
│   built-in delete button on completed rows, trashing via kookma Trashbin
│   ($:/plugins/kookma/trashbin, SOFT dependency: the fragment self-gates
│   on the macro's has[title], reuses kookma's icon + hint string,
│   invokes move-to-trashbin as a <$button> action child, carries no
│   data-hgsd-action so the central handler ignores it; ships no lingo).
│   The user's wiki swaps buttons via a $:/tags/hypergsd/Fragment/Row/Suffix
│   list override (drops the built-in delete, keeps trash).
├── images/                      6 SVG tiddlers ($:/tags/Image; globe = the
│                                realm-warning icon (GSD5's realm glyph);
│                                action/project/dashboard/convert/excerpt all in
│                                use)
└── ui/
    ├── new-gsd-modal.tid        creation modal chassis (title+create+submit; sections
    │                            are tag-driven, see ui/attributes/ + ui/modal/); the
    │                            title row carries NO wrapping label — the
    │                            placeholder names the input (label content would
    │                            displace the placeholder and pull sibling button
    │                            captions into the accessible name, and hidden
    │                            caption text must render through <$text> or it
    │                            linkifies, a hidden link voice access reads as a
    │                            click target) — the input, Create button and
    │                            create-another checkbox (core's own $checkbox
    │                            label) sit as flex siblings; carries
    │                            NO linking of its own — a pick row's plain new
    │                            button links through the AfterCreation panel-link
    │                            rule reading the state stamp. Submit
    │                            tail: $:/state/hypergsd/create-another=yes keeps both
    │                            temps and re-sends tm-modal (only the title wiped);
    │                            else closes and deletes all three temps
    ├── complete-warning-modal.tid  confirm modal for the completion warning
    │                            (hgsd-host param from tm-modal; re-evaluates the
    │                            tag list for display; complete-confirmed button)
    ├── ViewTemplate/            view-body (the shared panel chassis, plain-transcluded
    │                            by the two slots) + view-body-top/-bottom (the two
    │                            $:/tags/ViewTemplate injections, exact twins looping
    │                            the ViewPlacement tag list top/bottom) + view-body-project
    │                            (the ProjectView tag list host) + view-body-project-
    │                            buttons (Global/View; the four quick-add procedures);
    │                            contact/context bodies ship from their sub-plugins
    ├── view-placement/          the main plugin's $:/tags/hypergsd/ViewPlacement
    │                            members (action, project) — each carries
    │                            hgsd-type-tag + hgsd-config (the
    │                            $:/config/hypergsd/Placement/<key> side pick) +
    │                            hgsd-default (top/bottom); sub-plugin panels
    │                            (contact, context, references) arrive as members
    │                            of the same tag list
    ├── buttons/                 3 PageControls buttons
    ├── components/              Shared fragments: status-buttons (Global — the
    │                            dual-context status section renders it in the modal,
    │                            where Global/View resolves not), realm-selection
    │                            (sidebar's checkbox group: the fieldset itself is
    │                            inline display:grid — legend row 1, one label per
    │                            row, no stylesheet rule), visibility-list
    │                            (Global — hgsd-visibility-list(tag-list,
    │                            visibility-base, item-template, portions,
    │                            fold-visibility-base, bands): core's
    │                            list-tagged-draggable + ItemTemplate behind the
    │                            $set config-base the ItemTemplate reads; every
    │                            settings draggable — the list tabs, Panel and
    │                            modal, Fragments, the sidebar tabs — calls it;
    │                            renders the tag-basis note above each list —
    │                            lingo Settings/TagBasis/*, the tag pill via core's
    │                            tag macro; portions="no" (the sidebar blocks,
    │                            Group by / Sort by) drops the portion clause;
    │                            Global because the control panel renders at page
    │                            level), panel-items (Global — the ONE Panel
    │                            placement of the Fragment root:
    │                            hgsd-panel-items(linked-tiddler, panel-tag:"$:/tags/
    │                            hypergsd/Fragment/Panel") transcludes every member
    │                            after a VALUE LINK on every host surface
    │                            (pick-field's project/contact/sub-project picks,
    │                            the prereq rows — panel-tag overrides the family
    │                            for an exotic host); applicability rides the type
    │                            tick boxes keyed on the link TARGET's hgsd-type
    │                            (linked-type derived per call, the row engine's
    │                            item-type shape); order via the tag list's list
    │                            field; per-member visibility $:/config/hypergsd/
    │                            Fragment/Panel/visibility/<title>; pick-field's
    │                            panel-items is show/hide), prereq-row (Global
    │                            \procedure hgsd-prereq-row(item, direction:"own"):
    │                            one row of the prereq/dependants twins; direction
    │                            "own"/"item" swaps which tiddler's list the ×
    │                            trims, same bit and word as $hgsd.pick-append),
    │                            realm-warning (Global — the 1em globe beside value links
    │                            whose target falls OUTSIDE the current realm
    │                            selection, and on list rows whose ITEM does (same
    │                            hgsd-realm-selection scope as the list engine;
    │                            consumers: HOST-RENDERED, not fragments — the
    │                            row composer (after the Suffix loop), pick-field's
    │                            set state and the prereq rows call it directly,
    │                            one indicator behind the one switch; contexts
    │                            carry no realms and render no globe, and rows via
    │                            ui/list-items/realm, a Row/Suffix fragment
    │                            firing on unscoped surfaces such as project pages'
    │                            local lists — scoped dashboards never show it,
    │                            outside rows are invisible by construction; one
    │                            switch $:/config/hypergsd/realm-warning show/hide
    │                            in Settings), title-warning (Global — core's
    │                            bad-character title warning [\|\[\]{}] as ONE
    │                            procedure hgsd-title-warning(typed-value, mode)
    │                            over the TYPED VALUE (regexp's missing-tiddler
    │                            fallback tests the value itself, so one parameter
    │                            serves every surface); reuses core's lingo key
    │                            EditTemplate/Title/BadCharacterWarning (every
    │                            core translation renders), core's warning svg and
    │                            tc-message-box; the icon rides INSIDE the shared
    │                            hgsd-create-and-add shell (not per call site), so
    │                            every button-path typed creation inherits it with
    │                            zero wiring — pick-field both states, pick-append
    │                            rows, the contextualise fragment (a direct shell
    │                            caller), the modal's pickers, and any future
    │                            surface transcluding the shell; the keyboard fork
    │                            (hgsd-create-and-add-actions) is action-time and
    │                            never renders it; the titled rows with vertical
    │                            room take core's own box (warning-style="box":
    │                            modal title row, contexts add-row) — every other
    │                            surface renders the default icon form, the
    │                            realm-warning shape, including the realm pill
    │                            beside the pill (a one-line control takes a
    │                            one-line warning), live-updating through a
    │                            dedicated
    │                            [prefix[$:/temp/gsd-new-realm-name]] run in the
    │                            modal gate); the tooltip carries the substituted
    │                            message via search-replace (attribute values never
    │                            re-parse macrocalls); advisory only, never blocks
    │                            creation), list-item-template (the per-list
    │                            Settings row: core row + portion-picker + a
    │                            Group by / Sort by pair binding list-default
    │                            config natively; the member's heading field
    │                            names the key), portion-item-template (core row
    │                            + portion-picker — every other draggable's
    │                            row), portion-picker (the Portion select that
    │                            retags the member) and view-option-item-template
    │                            (the GroupBy/SortBy Settings rows), view-label
    │                            (shared caption and key fallback in both scopes)
    ├── config/                  28 files: 7 .multids list-visibility shadows + scalars
    │                            (new-action-navigate, new-project-navigate,
    │                            cleanup-age-in-days,
    │                            cleanup-archived-items,
    │                            cleanup-uncompleted-project-actions,
    │                            close-on-complete, dashboard-future-project-items,
    │                            group-by/sort-by hidden bases, inherit-tags,
    │                            picker-instant-commit/{fine,coarse},
    │                            pointer-coarse-tracker) + shortcuts/
    │                            + ShortcutInfo/ (4 keyboard bindings each;
    │                            titles are core-owned $:/config/shortcuts/* etc.)
    ├── control-panel.tid        the Settings → HyperGSD tab anchor
    ├── control-panel/           Behaviour + Colours + View placement + Project view
    │                            + Sidebar + Fragments + Sections (panel placement
    │                            + layout at top, then the panel/modal visibility
    │                            draggables) + Lists tab (nested tc-vertical tabs
    │                            over $:/tags/hypergsd/Settings/Lists: Project view,
    │                            Dashboards — whose inner list tabs live in
    │                            control-panel/dashboards/ under
    │                            $:/tags/hypergsd/Settings/Lists/Dashboard (core
    │                            pages + the Contact and Reference page tabs
    │                            shipping from their sub-plugins) and Fragments)
    │                            + item template
    ├── dashboards/              9 user-facing pages (title prefix `GSD/`;
    │                            Contacts/Contexts/References pages ship from
    │                            their sub-plugins)
    ├── group-by/                the shipped GroupBy members (project, realm,
    │                            status): data-only tag-list members —
    │                            hgsd-organisation-key + hgsd-group-filter (+ hgsd-types
    │                            relevance)
    ├── sort-by/                 Default order (no suffix runs) and the shipped
    │                            title, created, modified and completed pairs:
    │                            hgsd-sort-filter suffix-run expression +
    │                            hgsd-sort-category optgroup
    ├── attributes/              DUAL-CONTEXT sections: one tiddler per section,
    │                            BOTH tags ($:/tags/hypergsd/PanelTemplate +
    │                            ModalTemplate) + both column tags — main ships
    │                            status + project; Contacts ships contact, Ticklers
    │                            tickler + tickler-repeat. Chassis contract:
    │                            view-body and new-gsd-modal set
    │                            section-target/-type/-mode/-status-target around
    │                            their loops (panel: currentTiddler for both; modal:
    │                            the data temp + state temp). gsd_status is NOT
    │                            seeded on the modal temp (pass-through would
    │                            overwrite per-type resolution);
    │                            gsd_project/gsd_contact ARE seeded inheritance in
    │                            hgsd.new-button. pick-field gained tiddler (write
    │                            target, blank=currentTiddler) and
    │                            new-button="hide" (modal: modals do not stack).
    │                            Panels and the modal use hgsd-status-buttons,
    │                            also used by list rows. Activation writes the
    │                            saved status or the modal's per-type draft.
    ├── modal/                   2 modal-only sections (type, realm), tag-driven;
    │                            context ships from Contexts
    ├── panel/                   4 panel-only sections (complete/convert/prereq/
    │                            dependants), tag-driven; prereq/dependants are
    │                            thin callers of the shared twins:
    │                            hgsd-prereq-row draws each row and
    │                            $hgsd.pick-append adds, both keyed by one
    │                            direction bit ("own" vs "item") — commit-kind
    │                            append/append-to-picked rides inside
    │                            pick-append; both wrap the add-row in a
    │                            caller-side label naming its picker (sr-only
    │                            caption duplicating the visible one — the
    │                            label cannot start at the caption, the rows
    │                            between would join the input's accessible
    │                            name, and $edit-text forwards no id, so
    │                            for/id cannot reach the widget's input;
    │                            commit-button captions trail the name, the
    │                            accepted cost — the contexts modal's add-row
    │                            label is the same shape over its pills strip)
    ├── list-items/              7 self-gating row fragments (complete/status/
    │                            body-text/delete/comp-date/project/project-link;
    │                            + the trash alternative shipped from the
    │                            hypergsd-trashbin sub-plugin), tag-driven:
    │                            Prefix-tagged render before the title link,
    │                            Suffix-tagged after; single row composer
    │                            \procedure hgsd-item() in hgsd-list.tid (GSD5's
    │                            gsd5-item + GSD5ListItemPrefix/Suffix lineage);
    │                            project-link jumps to gsd_project with the target
    │                            title as tooltip, suppressed via storyTiddler
    │                            (the enclosing view) and current-group (the
    │                            grouped heading) — contacts ships the
    │                            gsd_contact counterpart (ui/list-items/
    │                            contact-link)
    ├── lists/                   11 reusable list blocks ($hgsd.list invocations;
    │                            references-list ships from References)
    ├── shortcuts/               2 KeyboardShortcut triggers (modal openers)
    ├── sidebar/                 Capture + Review tabs ($:/tags/SideBar). capture/
    │                            holds the tab chassis + $:/tags/hypergsd/Capture
    │                            members: default-realm (the <$hgsd.realm-picker> call,
    │                            "Default realm:" label), new-action/new-project
    │                            buttons, realm-note (new-contact ships from
    │                            Contacts, new-reference from References,
    │                            new-context + default-context from Contexts).
    │                            Both tabs render through hgsd-portions-core
    │                            (modules/section-portions): members of
    │                            $:/tags/hypergsd/Capture and $:/tags/hypergsd/Review
    │                            group by their Portion/<n> tag, numbers only, one
    │                            stacked div per portion (.hgsd-sidebar-portions;
    │                            within-portion order = engine sortByList: the tag
    │                            list's list field first, member pins, then engine
    │                            order), entries in ui/sidebar/review/ shipped by
    │                            their owning plugin
    ├── stylesheet/              7 stylesheets: base (shared utilities),
    │                            sections, lists, pills, colour-manager,
    │                            hgsd-status-colours (status→colour dictionary),
    │                            print (@media print — hides interactive
    │                            controls on paper via the hook classes;
    │                            dashboard strips retain only the selected
    │                            grouping label and active filters; also hides
    │                            blank fields — single-value pickers,
    │                            empty prerequisite/dependant sections, the
    │                            unset tickler date — when Behaviour's print
    │                            toggle is set to hide; the add-row
    │                            hides behind the same section hook)
    └── tags/                    folder names MIRROR the two title namespaces:
                                 GSD/ holds tiddlers titled under $:/GSD/
                                 (Action, Project — the identity tags; Contact
                                 and Reference ship from their sub-plugins,
                                 which repeat the GSD/ folder convention),
                                 HyperGSD/ holds those titled under
                                 $:/tags/hypergsd/ (AfterCreation,
                                 Capture, Complete/Warning, GroupBy,
                                 Inheritance, the Fragment placements,
                                 ListItemSuffix, Lists/{Action,Dashboard,Project},
                                 ModalTemplate, PanelTemplate, ProjectView,
                                 Review, SortBy, Strip, Type, ViewPlacement
                                 — the control tag lists). Paths are
                                 organisational only (the title: field names
                                 the tiddler, never the file path), so any
                                 tag list title sits at a predictable path;
                                 ContactAction + Lists/Contact ship from
                                 Contacts, Lists/Context from Contexts, and
                                 GSD/Contexts — the contexts dashboard — is
                                 that sub-plugin's type tag list. Portion/N
                                 tags exist by use, no tag tiddlers.
```

## 3. Layering and coupling (hand-traced)

Rendering pipeline (dashboard path):

```
ui/dashboards/*            tag-driven loops ($:/tags/hypergsd*List; order =
  │                        the tag list — core-owned list field plus member
  │                        list-before/list-after pins, blocks gated by
  │                        visibility)
  └─ ui/lists/*            one <$hgsd.list> each (+ realm/group wiring)
       └─ $hgsd.list       realm set-arithmetic → pre-bracketed `hgsd-titles`
            └─ hgsd-render-inner   <$refresh> freeze + <$eventcatcher>
                 ├─ list-item fragments ×4 (pure <input />/<button> + data-* attrs)
                 └─ click → hgsd-handle-click (modules/event-handler.tid)
                              complete | status | delete dispatch
```

Manual row order is a native `list` field on `$:/keepstate/hypergsd/list-order/<host>/<member>`; inline lists use their qualified heading declaration instead of a member title. Each renderer applies this order after its automatic sort, without changing membership. `modules/manual-list-order.js` seeds from the effective sort and moves only the displayed group's slots. Reset deletes the record independently of the view's sort and group settings.

`$hgsd-ordered-list` uses core list refresh to patch moved rows, including on the first move. `$hgsd-order-rows` delegates native link drag events for one rendered list, marks a destination in the DOM, validates current eligibility on drop, and leaves other targets to the wiki's own drag-and-drop handlers.

Both list gates scope view-setting writes (`list-view/<host>/<heading>`) and default-setting writes (`list-default/<heading>`) by exact title. Sort, group and include-ungrouped changes reach every copy of the affected view; a changed default also reaches other hosts using that heading. Shared settings such as the visible SortBy members still reach all lists.

ViewTemplate path: `view-body-top`/`view-body-bottom` (both `$:/tags/ViewTemplate`,
before/after core body, looping the `$:/tags/hypergsd/ViewPlacement` tag list:
per member, the type-tag match + `hgsd-config`/`hgsd-default` side pick the
hook, the `list` field orders the bodies) → shared
`view-body` panel (styled `<fieldset>` chassis; `data-hgsd-complete` reflects the viewed tiddler's own `gsd_complete` field, so only `true` dims the panel, even if the Complete section is hidden; sections from two tag loops over
``$:/tags/hypergsd/PanelTemplate` portioned via modules/section-portions (Portion/N + the Top/Full bands), visibility-guarded; the chassis passes the
core fold state so sections configured Hidden fold with the tiddler —
see hgsd-transclude-member; both this gate and the slot gate admit
`[prefix[$:/state/folded/]]` so the built-in fold toggle reaches the reveals) +
`view-body-project` (own `$refresh`+`$eventcatcher` wrappers around the
`$:/tags/hypergsd/ProjectView` tag list rendered through
hgsd-dashboard-portions — the five ui/project-view members
(next/waiting/future/subprojects/completed) are thin `$hgsd.list` calls
(same widget as the dashboard lists; Sort by enabled without Group by,
`realm-scope=""` keeps the project's own page
unscoped, quick-add buttons travel through the add-button slot; the completed
member keeps its $hgsd.toggle disclosure; `section-target` carries the project
past the chassis's block-mode transclusion) +
`view-body-contact` (sub-plugin; the same
hgsd-dashboard-portions chassis as view-body-project over the
$:/tags/hypergsd/Lists/ContactAction tag list and visibility base — the
completed list is a Portion/Full member self-toggling via $hgsd.toggle) +
`view-body-context` (per-context dashboard for `GSD/Contexts`-tagged
tiddlers; the same hgsd-dashboard-portions chassis over the
$:/tags/hypergsd/Lists/ContextAction tag list and visibility base — its
lists are `$hgsd.list` blocks: next/waiting/future for the context plus the
Portion/Full projects member (every project tagged with the context, the
subprojects sort, !is[system] keeps archived renames out), pinned by
the tag tiddler's list field. Each heading's + opens the matching action
status or an active project, adding the viewed context to the modal's
editable `gsd_context` list. Per-block visibility:
`$:/config/hypergsd/Lists/ContextAction/visibility/*`, Settings → Context page
drag tab; group-by-project via the shared $:/state/hypergsd/context-group
toggle — the view's own fold reveal nests a second one around heading and
toggle, so folding hides the whole context block).

Creation path: `$hgsd.new-button` → seeds `$:/temp/gsd-new-temp`
(gsd_project, gsd_contact) + `$:/temp/gsd-new-state`
(hgsd-type, per-type status memory) + `$:/state/hypergsd/effective-realm`,
and forwards the RESOLVED caller (explicit parameter else currentTiddler) into
tm-modal so the Inheritance rules' caller harvests cover panel and list
quick-adds
→ `tm-modal` → `ui/new-gsd-modal` (chassis: keyboard wrappers, title input, create
button, Attributes `<fieldset>`; attribute rows from two tag loops over
`$:/tags/hypergsd/ModalTemplate` portioned via the same chassis, transcluding the
tagged sections (ui/attributes/* dual-context, ui/modal/* modal-only, sub-plugin
sections), visibility-guarded, chassis variables propagate; the section tree sits inside a
`<$refresh>` gate — prefix/tag runs only, never a literal `[[title]]` run which
emits unconditionally and defeats the gate, and NEVER a run-level `:and`
(one `:and` chain per filter: it intersects the whole accumulated output and
replaces it, so a second scoped chain mid-list starves every earlier run —
the modal's add- run is ONE unscoped prefix instead: refresh.js evaluates the
subfilter over the CHANGED titles, and while the modal is open nothing behind
the mask can write add- temps, so the one run admits this modal's pick-field
drafts (data-temp suffix) and pick-append drafts (state-temp suffix) alike)
plus a `$:/state/popup/tag` run admitting core tag-pill dropdowns, and the
title input writes to
`$:/temp/gsd-new-title`, outside the whitelist, so title keystrokes never
re-render the sections) → `hgsd-modal-submit` (project resolution + status cascade only) →
`create-gsd-tiddler` (tags + fields + side-effects, §5) — which transcludes
`$:/tags/hypergsd/Inheritance` members at the point of creation (contract
vars create-title/new-type/calling-tiddler/new-data-title/new-state; core ships
informal-tags — caller's tags except system and registered type tags, blank caller =
nothing — and realm; HyperGSD-Contexts ships context-tags; the contract is
Inheritance; plain tag scan, removable by untagging; runs only in the submit
action — no render path).

Picker path — two layers. **`$hgsd.pick`** (raw): prereq/dependants section
add-rows (per-tiddler temp `$:/temp/hypergsd/add-prereq-<title>`, grouped by
project, extended search). **`$hgsd.pick-field`** (3-state field editor
wrapping the picker): the unified project/contact sections (ui/attributes,
both panel and modal contexts — the `tiddler` parameter points the modal's
instance at the data temp) are each a single invocation — the widget owns
the empty/set/editing machine, enter/escape, save/blank-clears, the embedded
new-button (below in empty state, adjacent in the editing field; the
fallback itself never renders in a modal host — hgsd-new-fallback's ambient
section-mode gate, so no section passes anything), and
`realm-scope="tiddler"` candidate scoping; its state lives at
`$:/state/hypergsd/edit-<field>-<title>` and `$:/temp/hypergsd/add-<id>-<title>`
(deterministic titles, not `$qualify`, so simultaneous tiddlers stay isolated).

Refresh guards (whitelists passed as `subfilter` to `<$refresh>`):
all four GSD gates (view-body, view-body-project, view-body-contact, list
engine) open on listed types via the GENERIC run (draft-immune: [!is[draft]tags[]] heads the chain — drafts inherit the base tiddler's tags, so without the head every editor keystroke opened every gate carrying the subfilter)
`[subfilter<hgsd-type-gate>]` (a `$:/tags/Global/View` \procedure shared by panels and dashboards, imported by both story and HyperGSD window templates)
`[tags[]] :and[tag[$:/tags/hypergsd/Type]]` — input-driven: emits the
known-type tags carried by the changed tiddlers; extension types work
with zero core edits). It MUST stay a plain additive subfilter run — inlining
its text where another `:and` chain exists would wipe that chain, and a
`:and` chain placed mid-whitelist wipes every run before it (a
`[tags[]] :and[prefix[...]]` realm-membership run placed after
the type-gate run replaces the accumulated output and silently closes the
gate — suffix runs APPEND, `:and` REPLACES; one `:and` chain per filter).
The list engine whitelists the type gate + listState match + `$:/config/hypergsd`;
the Review sidebar whitelists realm tags + context tag + state. The list engine
deliberately has NO `$:/state/hypergsd` run: a state run would only add cross-list
amplification — the buster (below) covers what matters. The CONTEXTUALISE runs
(three narrow prefixes — `$:/state/hypergsd/contextualise`, `$:/state/popup/pick-contextualise`,
`$:/temp/hypergsd/add-context-` — in BOTH list-engine gates, view-body-project and
view-body-contact) are the one sanctioned exception: the contexts sub-plugin's row
fragment (its Row/Suffix contextualise button) holds an inline $hgsd.pick
cluster behind an inline reveal INSIDE the freeze, so its state/temps must be able
to open and live-filter there; feature-owned prefixes, no other writers, so the no
cross-list amplification property holds (typing in one picker descends every frozen
list — inherent to live filtering, scoped to this feature). **OUTER DERIVATION GATE**:
$hgsd.list's derivation $let tree (list-filter evaluation + realm
scope arithmetic) sits inside its OWN `<$refresh>` ABOVE the row-freeze — before
it, every global refresh descent re-evaluated those filter-valued attributes
(~0.3ms per item per visible list per cycle: ~300ms at 1000 actions for the
Dashboard page, on edits unrelated to GSD). Its whitelist = exactly what the
derivation reads — the type gate, `[prefix[$:/GSD/Realm/]]` (tag-tiddler edits),
`[prefix[$:/config/hypergsd]]` (realm-selection, dashboard-future-project-items, grouping),
and `[!is[tiddler]]` — DELETIONS (a deleted title carries no tags, so no other
run catches it; without this run deleted rows would ghost until the next
relevant edit) — PLUS the three contextualise runs as PASS-THROUGHS (the
derivation reads none of them; without them the fragment's state changes never
reach the row-freeze below). Realm-membership runs are neither needed (GSD items are covered
by the type gate; non-GSD tiddlers cannot alter list membership) nor legal
(the `:and`-wipe above). Measured: unrelated-edit cost 285ms → 3ms at 1000
actions (flat — the residue is page chrome). **ROW FREEZE**:
each row's content sits behind its own `<$refresh>` gate in `hgsd-item`,
so a RELEVANT item edit (one row's own item changed) descends only that
row — unrelated-but-GSD edits, which the inner gate admits, cost one
filter evaluation per unchanged row instead of that row's whole fragment
tree (status pills, tag lists, label lookups). The row whitelist is
COMPOSED per list in hgsd-render-inner: the engine base
(`[match<currentTiddler>]` — input-driven, a changed title passes only if
it IS the row's item; fragment tag lists + visibility config; drafts)
plus every ListItem member's `hgsd-refresh-whitelist` field (split on spaces;
runs must be single bracketed tokens) — a stateful fragment DECLARES its
own state deps there instead of the main plugin hardcoding them
(hypergsd-contexts/context: the three contextualise runs;
hypergsd-ticklers/tickler: the pick-popup prefix). Membership (row
added/removed) stays with the outer string-buster rebuild. Measured:
open-list status-change refresh 800–900ms → ~210ms (headless);
click-with-dashboard 1.6s → ~1.05s (browser; the residue is the
membership rebuild). The view-panel gate scopes picker temps per panel — the FIRST
run pair `[prefix[$:/temp/hypergsd/add-]] :and[suffix<currentTiddler>]` (order
matters: `:and` replaces output so far; later runs append) so typing into one
panel's picker refreshes only that panel; the pair resolves because refresh.js
evaluates the whitelist in the gate's own scope (§ refresh.js above). BELOW the
body gate, every section member transcludes through a PER-MEMBER gate
(hgsd-transclude-member in section-portions.tid): a member carrying an
`hgsd-refresh-whitelist` field gets its declared runs INSTEAD of the host's
blanket temp runs (`member-gate-base`, set by view-body for panels and
new-gsd-modal for the modal — dashboards set none and skip the gate, their
chassis whitelist already composing member declarations), so picker typing
reaches the sections rendering that picker and no sibling; an undeclared
member keeps blanket admission and never freezes (shipped declarations:
project, prereq, dependant, contact, context, tickler). The host's
member-gate-common runs apply to every member, declared or not — the modal's
data/state temps, without which a declared section starves on its own host's
direct writes (clearing Of project, instant commits, the type select). The relationship rows
sit behind their own freeze inside prereq/dependants (type-gate + deletions
only) — typing never re-runs the reverse-lookup scan. The MODAL chassis carries
ONE unscoped add- prefix (nothing behind the mask can write add- temps, so the
single run admits exactly the modal's own drafts) plus the same member-gate
mechanism below. The project/contact view templates
scope by SUBTRACTION runs (only one `:and` chain is possible per filter — a
second would wipe the first's output): additive runs admit all
gsd-list/show-completed temps, then
`-[prefix[$:/temp/gsd-list/]!prefix<this-list-prefix>]` and
`-[prefix[...show-completed/]!suffix<currentTiddler>]` drop other hosts'
temps — a completed-toggle/collapse/state-write in one view refreshes only
that view (~90% fewer filter calls with 10 views open). Whitelist authoring
rules: prefix/tag runs only — a literal `[[title]]` run emits unconditionally
and defeats the gate.
`search:title` must NOT be used for host scoping: it is case-insensitive
substring AND term-split (e.g. term "x" matches "-Next Actions"), so it
cross-matches hosts. NOTE on reading `$refresh` behaviour: a PERMITTED descent
still returns false when nothing below re-rendered (`return this.refreshChildren(...)`
propagates children verdicts) — "returned false" ≠ "was blocked"; instrument the
whitelist evaluation, not the return value, when debugging gates. **Shadow-config trailing newline**: a `.tid` shadow's
body includes the file's trailing newline (`get[text]` on
`$:/config/hypergsd/dashboard-future-project-items` yields `"hide\n"`), and `match[]`
is EXACT string equality (core `filters/match.js`), so any comparison of a
shadow-read value MUST append `trim[]` after `get[text]…else[...]` — e.g.
`get[text]else[hide]trim[]match[hide]`. Same applies to values arriving via
`{{shadow}}` attribute transclusion (`group-state`) — trim at the comparison
site. State tiddlers written by checkboxes/radios/buttons carry clean values.
**`<%if%>` has no balance validation**: an orphan `<%endif%>` or
mismatched chain renders as literal text in the page — check
`<%if ` count == `<%endif%>` count per file.
**`tagging[]` is INPUT-driven and silently ignores its operand** (core
`filters/tagging.js` maps each input title to its tagging[] set, never reads
options.operand): `tagging[$:/tags/X]` returns every tiddler tagged with ANY
input title, not members of $:/tags/X. Always write the literal-input form
`[[$:/tags/X]] :and[tagging[]]` — which also respects the tag tiddler's
`list`-field ordering (the operand form produces thousands of empty
`<option>`s, and the modal $refresh gate's
`pick-` whitelist then re-renders all of them on every picker open, reading
 as "pickers don't load" on slower hardware). **Filter-parser position rules**:
parses reliably only as a filter's FIRST run — mid-filter a following `[[`
restarts a literal scan and swallows to the next `]]` (use `[title[X]…]`
anywhere); prefix-run subfilters (`:filter[…]` `:and[…]` `:then[…]`) must
start with a BARE operator run — a leading space or `[` is a parse error
("Missing ["); `then[<var>]`/`else[<var>]` do not parse — use the
`:then[enlist<var>]` prefix run for value fallbacks; `:and` does NOT
short-circuit on empty input (always evaluates its subfilter). Action-mode
checkboxes use the `filter` attribute (non-empty output = checked) +
checkactions/uncheckactions — `checked={{{…}}}` is inert. A bare single-bracket
run `[no-realm]` does not parse (write `[[no-realm]]`), which bites inside
action-listops subfilters because core prefixes them with `[all[]] `.
**Stylesheet tiddlers render through wikitext**: its typography rule converts
literal `--` to an en-dash (U+2013), silently killing CSS custom properties
(`--x: v` becomes `–x: v`, declarations dropped as invalid) — write the dashes
as `&#x2D;&#x2D;` entities, which decode after that pass (the entity form survives, the literal form does not). **`<$select>` content model**:
nothing that renders a DOM element may sit between `<$select>` and its
options — `<$reveal>` wraps content in a `span.tc-reveal`, and spec-valid
selects take only option/optgroup (+hr) children, so span-wrapped options
exist in the DOM but are not guaranteed to render anywhere. Whether they DO
render is a property of each OS's native select-widget backend, not engine
version (a picker's branch `<$reveal>`s made every picker
show only its none-option on Windows while same-version Linux
browsers still rendered the invalid structure leniently — the leniency
was luck; the shipped pattern replaces branch reveals with an `<%if%>` chain, which
compiles to `$list` and renders no element, making the DOM spec-valid on
every platform. NOTE: `HTMLSelectElement.options`/`.length` collects
DESCENDANT options on every engine, so DOM-count probes cannot catch this —
assert `:scope > span` is absent instead). The modal gates its attribute sections on ModalTemplate
+ temp/state/Realm prefixes, with the title input on
`$:/temp/gsd-new-title` outside the whitelist so title keystrokes never
re-render sections. Host names that are prefixes/suffixes of other hosts'
over-refresh — harmless, never under-refresh.

JS surface: `refresh.js` exports `exports.refresh` (`<$refresh subfilter>`);
render→execute→refreshInhibit pattern; no other module-type. No DOM listeners
of its own. The subfilter is evaluated WITH the widget as filter context
(passed as the widget argument to `filterTiddlers`), which is what allows
whitelists to reference `<currentTiddler>`; subfilters without variables are
unaffected. Two behaviours matter for consumers:
1. A whitelist match only PERMITS a normal refresh descent
   (`refreshChildren`) — widgets whose attributes are unchanged still ignore
   it. Core's filter-mode `<$checkbox>` never re-evaluates on tiddler
   changes, so checkbox visuals freeze behind a gate even when the state
   tiddler is whitelisted.
2. ANY additional attribute acts as a ''buster'': if its value changes
   between renders the widget runs `refreshSelf()` — children destroyed and
   recreated, every child widget re-executed. This is the reactive-UI fix:
   `hgsd-filter-buster=<<hgsd-titles>>` (list titles) and
   `hgsd-realm-buster={{{ …get[list]else[pristine]] }}}` (review sidebar
   checkboxes, in ui/components/realm-selection) both force
   full re-render when their derived value changes.

Coupling notes:
- `hgsd-render-inner` receives pre-computed titles as a **string attribute**
  (`hgsd-titles`), so realm math happens exactly once per list.
- Rows compose through ONE shared `\procedure hgsd-item()` in hgsd-list.tid
  (ListItem Prefix/Suffix tag loops around the title link). No view-body
  keeps its own `hgsd-row` wrapper — view-body-contact renders through the
  chassis members and view-body-project through the ProjectView members,
  which call `hgsd-item` directly outside the engine's
  per-list whitelist (hence the `hgsd-row-whitelist-expression` function's param default).
- Extension surface: Type tag list, AfterCreation, PanelTemplate/ModalTemplate
  (+ Group tags), ListItem Prefix/Suffix, Strip, dashboard list tags (incl.
  ContactAction), per-list visibility, KeyboardShortcut triggers (see
  HyperGSD API). No pre-fork relic hook tags remain.
- Colour editor: `ui/stylesheet/colour-manager.tid` does
  `\import "$:/PaletteManager"` — a CORE tiddler since TW 5.3; the
  editor renders unconditionally from the Colours settings tab.

## 4. Data model (tags first, fields second)

Identity tags (one per tiddler, except realms):

| Tag | Meaning |
|---|---|
| `$:/GSD/Action` | action item |
| `$:/GSD/Project` | project (may nest via gsd_project) |
| `$:/GSD/Contact` | person/context of delegation |
| `$:/GSD/Reference` | reference material |
| `$:/GSD/Realm/<name>` | realm membership (any GSD item may carry one; `prefix[]`+`tagging[]` used for catch-all set math) |
| `GSD/Contexts` (the dashboard tiddler) | opts ANY tiddler in as a GTD context |

Persisted fields (set by modal/panel fragments/handler):

| Field | Values | Set by |
|---|---|---|
| `gsd_status` | `next`/`waiting`/`future` (actions), `active`/`future` (projects) — the vocabulary is hardcoded in modules/status-sets; replacement = shadow the whole status-sets tiddler; the shipped lists/sections stay the shipped five | status buttons, convert, modal |
| `gsd_complete` | `true`/`false` | complete fragments/handler. Incomplete is always checked as the positive `gsd_complete[false]` — every creation path seeds the field, so a missing value is not "incomplete"; the one negative check is list-items/body-text (not type-gated, must pass field-less types such as contacts) |
| `gsd_comp_date` | UTC timestamp `YYYY0MM0DD0hh0mm0ssXXX` | completion actions (cleared on uncomplete) |
| `gsd_project` | parent project title | project picker, modal |
| `gsd_contact` | **single** contact title (design decision) | contact picker, delegation |
| `gsd_prerequisites` | title **list** of actions this one depends on | prereq picker `listops`, panel-link stamp |
| `gsd_action_status` / `gsd_project_status` | per-type draft memory (modal UI persistence across type switches) | status buttons in draft mode |

Working-only fields (never persisted on real tiddlers): `hgsd-type`,
`gsd_status` pick + per-type memory, `gsd_context`
— these live on `$:/temp/gsd-new-state` during
modal editing; the data fields (`gsd_project`, `gsd_contact`, `gsd-title`)
live on `$:/temp/gsd-new-temp` (Grade-2 temp split, §5). Removed vs GSD5:
`gsd_realm`, `gsd_tickdate`, `gsd_action` (migrated to `gsd_prerequisites`),
`gsd_type` (renamed `hgsd-type`).

## 5. API surface (code-verified)

Widgets (`$:/tags/Global` unless noted):

| Widget | Params | Role |
|---|---|---|
| `$hgsd.list` | `definition`, `filter`, `show-sort`, `show-group`, `add-button`, `future-items-sweep`, `realm-scope`; inline `list-heading` and `list-filter` | A declared list uses the registered `hgsd-type` as its indexed source. `hgsd-filter` and `filter` narrow that source. `caption` supplies the public identity and shared default key; `hgsd-sort` and `hgsd-group` name author defaults by option key. Picker visibility does not affect organisation or Settings. Inline filters need no definition. |
| `$hgsd.new-button` | gsd-type, gsd-status, gsd-complete, gsd-project, gsd-contact, gsd-realm, gsd-update-status, gsd-calling-tiddler, class/style/aria-label/role/tooltip/disabled | seeds temp tiddler + opens creation modal |
| `$hgsd.pick` | tiddler, field:"pick", list-filter, placeholder, none-label:"-- none --", none-value, group-by (any field), none-group-label:"(none)", initial, id, search-mode:"title"\|"extended", focus:"no", realm-scope:"[subfilter<hgsd-realm-selection>]" | searchable popup select w/ generic optgroups; realm-scope = always-evaluated filter (scope list: realm tags + no-realm sentinel; "" = everything via hgsd-realm-all). Display-neutral (no root wrapper): native inline handle; flex hosts stretch it via hgsd-sizer-select on the input |
| `$hgsd.pick-field` | field, tiddler:"" (write target, blank=currentTiddler — the modal's drafting editor), new-button:"show" ("hide" overrides to suppress the plain new-button fallback; modal hosts are suppressed automatically by hgsd-new-fallback's ambient section-mode gate), list-filter, id, label, group-by, none-label, none-group-label, new-type (blank=omit), new-status:"next", new-update-status:"no", search-mode, placeholder, realm-scope:"[subfilter<hgsd-realm-selection>]", panel-items:"show" ("hide" — no Panel adornments in the set state) | 3-state field editor (empty/set/editing) wrapping `$hgsd.pick` |
| create-gsd-tiddler | gsd-type,gsd-status,gsd-complete,gsd-update-status,gsd-calling-tiddler,new-title,gsd-realm-tags,gsd-context-tags | modal create procedure. Grade-2 temp SPLIT: $:/temp/gsd-new-temp = DATA fields only (pass-through loop copies every field onto the created tiddler, blanks skipped via hgsd-set-field-if-present — structural exclusions as negated title runs; -enlist[...] negated runs DO NOT parse); $:/temp/gsd-new-state = internal (hgsd-type, gsd_status pick, per-type memory, gsd_context, inherited contexts). gsd_status/gsd_complete written explicitly (resolution-owned); gsd_project/gsd_contact validated in submit then written back to the data temp for the loop. Both temps deleted on submit only (cancel keeps entries by design). A sub-plugin modal section writes gsd_whatever to the data temp — zero main-plugin changes |
| `$hgsd.realm-picker` | state-tiddler:"$:/state/hypergsd/effective-realm" | plain realm `<$select>` bound to a state tiddler; public sub-plugin surface (single internal caller: capture default-realm) |
| `$hgsd.convert` | current-status, class/style/aria-label/role/tooltip | action→project (next→active else future, clears prereqs, retags) |
| `$refresh` (JS) | subfilter | inhibits child refresh unless changed tiddlers match filter |

Procedures: `hgsd-handle-click` (the dispatcher), `hgsd-render-inner(hgsd-titles)`,
`hgsd-pick-list`/`hgsd-pick-select`/`hgsd-pick-scoped`/`hgsd-pick-ui`/`hgsd-pick-commit`
(picker internals: option rendering, the 8-row listbox select, realm scoping, popup
chrome, instant-commit dispatch — all list evaluation lives inside the popup reveal
so a closed picker evaluates no candidate filters), `hgsd-item()`
(the shared row composer: ListItem Prefix/Suffix loops around the title link),
plus, in hgsd-list.tid, `hgsd-row-whitelist` (the outside-the-engine row whitelist),
`hgsd-strip-radio`/`hgsd-render-grouped`/`hgsd-render-flat` (the view strip and
its two renderers); `modules/list-declarations.tid` shares the heading, type and
offered-member resolvers with Settings. For static Next actions, the widget reads
the member's filter directly. For References, the widget appends the project
selection predicate at runtime to `[tag[$:/GSD/Reference]!is[system]]`; Settings
uses only that base. An optional `hgsd-types` supplies type evidence that syntax
cannot; legacy heading-only Settings members retain globally enabled options.
Shared chassis and
components elsewhere: `hgsd-section-portions`/`hgsd-dashboard-portions`
(modules/section-portions), `hgsd-visibility-list`/`hgsd-panel-items`
(ui/components), `hgsd-create-and-add` (modules/create-and-add),
`hgsd-run-after-create` (modules/run-after-create) and `hgsd-do-complete`
(the completion toggle inside the click dispatcher),
`hgsd-status-buttons(target-tiddler,current-type,presentation,draft,inherited-status)`
(shared by rows, panels and the new-item modal),
`hgsd-modal-submit()`, `create-gsd-tiddler(gsd-type,gsd-status,gsd-complete,
gsd-project,gsd-contact,gsd-update-status,gsd-calling-tiddler,new-title,
gsd-realm-tags,gsd-context-tags)`, `gsd-select-action`,
`add-context-actions`, `new-*-button` ×8 (project/contact/views). Pill colours:
the stylesheet's generated rules read the colours dictionary via `getindex`
directly. All status pickers use `$button` widgets with `aria-pressed` for
saved or draft status and `focusgroup="toolbar wrap"` for one Tab stop and
arrow-key focus movement where supported. Elsewhere each button remains
individually tabbable. Only activation writes; the modal writes its state
tiddler and type-specific memory, not an existing item. List rows use compact
glyphs and the other surfaces use full labels. The legacy radio renderer can
still be imported explicitly.

Event delegation contract (controls handled by `hgsd-handle-click`):
`data-tiddler` (target title) + `data-hgsd-action` ∈ {`complete`,`complete-confirmed`,`status`,`delete`}
+ `data-status` (new status) + `data-hgsd-status-field` (optional per-type
persist); controls must sit inside `.hgsd-interactive` under an `$eventcatcher`
with selector `.hgsd-interactive input, .hgsd-interactive button` and both
`$click` and `$change` bound to the handler for legacy status radios. The
shared status buttons invoke their own actions and do not use this contract.

Completion side-effects — ONE mechanism: raw-HTML checkboxes inside `$eventcatcher` regions
dispatch to `hgsd-handle-click`, whose `hgsd-do-complete` sets
gsd_complete/gsd_comp_date (date stamp on check, cleared on uncheck), then
promotes dependants via exact `enlist-input[]match`. Completing (never
un-completing) first gates on $:/tags/hypergsd/Complete/Warning — the list
field is the membership (delete a title to retire the warning, shipped
built-in included; ui/tags/HyperGSD/Complete/Warning.tid): a tripping member
(conditions filter, ambient host-title, output = the items to link) pops
ui/complete-warning-modal.tid instead (identical-value gsd_complete re-write
with $timestamp=no resets the natively-toggled checkbox; tm-modal carries
hgsd-host + hgsd-from-item + explicit tv-story-list/tv-history-list). Its
complete-confirmed button re-enters the handler (still-incomplete guard —
do-complete TOGGLES), then closes the modal. Completing from the item's own
page (currentTiddler match at the click site; the modal learns it via
hgsd-from-item) additionally removes the item from $:/StoryList per the
close-on-complete mode ($:/config/hypergsd/close-on-complete: never /
own-page / always — own-page closes only own-page completions, always closes
from any origin) — a direct list write, never tm-close-tiddler (the modal's
body swallows that message).

Creation side-effects (`create-gsd-tiddler`): type + **all union realms** +
context tags applied (realm union = effective-realm contribution — name, or
the typed new-realm name — plus every `$:/GSD/Realm/` tag of the calling
tiddler, deduped; effective `none`/blank contributes nothing); modal pickers
scope candidates to realm-less ∪ the same union (`realm-scope="union"`).
Action/project get status+complete+project+contact; when created complete,
`gsd_comp_date` is stamped at submit in the same UTC format as the completion checkbox.
Caller action→`waiting` /
caller project→`future` when `gsd-update-status=true`; contact created from an
action is auto-assigned to that action's `gsd_contact`; action created from an
action gets the caller in `gsd_prerequisites`; navigation per
new-action-navigate/new-project-navigate; temp deleted **only on submit** (cancel
preserves entries).

`realm-scope` (on both picker widgets AND `$hgsd.list`): ALWAYS evaluated as
a filter; output is the scope list — allowed realm tags plus the literal
`no-realm` sentinel when realm-less items are included. Default
`[subfilter<hgsd-realm-selection>]` (the review sidebar's selection; pristine
state = everything); blank falls back to `[subfilter<hgsd-realm-all>]` via a
`$set emptyValue` (everything — observably identical to unscoped, so no
special-case branches exist); any other value evaluated as given (direct
filters and composed scopes work). Arithmetic + scope-list procedures
(`\procedure`s work identically as subfilter<> operands) live in
modules/realm-scopes.tid.

Keyboard: `alt+A` / `ctrl+alt+P` open modal (delete gsd_project from temp
first). `((hgsd-modal-submit))` (Enter by default) submits from the title
input; elsewhere Enter activates the focused control. `((hgsd-modal-close))`
(Escape by default) closes the modal.

## 5a. Configuration surface

| Namespace | Purpose |
|---|---|
| `$:/config/hypergsd/new-action-navigate` / `new-project-navigate` | navigate to new tiddler (default yes) |
| `$:/config/hypergsd/cleanup-uncompleted-project-actions` | show or hide completed actions of uncompleted projects on Cleanup (default hide) |
| `$:/config/hypergsd/dashboard-future-project-items` | show or hide items under future projects on dashboards (default hide; parentless items always pass; Dashboards tab checkbox) |
| `$:/config/hypergsd/Placement/{Action,Project,Contact,Reference}` | HyperGSD content above/below body per GSD type (defaults bottom/bottom/top/top; all four render from the ViewPlacement tag list in the View placement tab) |
| `$:/config/hypergsd/panel-layout` | section orientation: `vertical` (default) keeps groups as side-by-side stacks; `horizontal` flattens them into one wrapping flow (`display: contents`) — panel and modal share it (Panel and modal tab radio) |
| `$:/config/hypergsd/cleanup-age-in-days` | cleanup minimum age in days before completed items appear (default 14; the !days:gsd_comp_date threshold, under $:/config/hypergsd so it rides the config-prefix refresh gates) |
| `$:/config/hypergsd/cleanup-archived-items` | show or hide archived items ($:/GSD/-prefixed archive renames) in the cleanup lists (default hide; the page checkbox swaps the lists' conditional exclusion prefix for a never-matching sentinel — Cleanup/ArchivedItems lingo) |
| `$:/config/shortcuts/*` + `$:/config/ShortcutInfo/*` | 4 keyboard shortcuts |
| `$:/config/hypergsdPanel/visibility/<section>` / `$:/config/hypergsdModal/visibility/<section>` | per-section show/hide (`show`\|`hide`, default show) — written by Sections tab checkboxes, read by the panel/modal tag loops |
| `$:/tags/hypergsd/Type` + members (`hgsd-type` field) | **type tag list** — item-type tag-tiddlers (the `context` member ships from the HyperGSD-Contexts sub-plugin, `contact` from HyperGSD-Contacts, `reference` from HyperGSD-References); drives the generic refresh gate (`modules/type-gate.tid` `\procedure hgsd-type-gate`), the modal Type dropdown, and the creation paths' type→tag mapping (`\function hgsd-type-tag` in modules/create-and-add.tid; unique `hgsd-type` values are an extension-author contract, `first[]` guards duplicates). Naming: `hgsd-type` follows core's hyphenated shadow-config convention (caption, list-after, plugin-type) — dotted fields (draft.of, throttle.refresh) are transient/behavioral, not config. The modal temp's selected type is also `hgsd-type` |
| `ui/panel/dependants` mirror picker | the "Prerequisite of" section carries the full DependsOn interaction writing the OTHER side: picker over incomplete actions minus self (the literal filter carries a `-[<currentTiddler>]` run — variable operands resolve at evaluation, so self-exclusion needs no dynamic composition), add/remove write the PICKED action's `gsd_prerequisites` (both sections' rows sort `gsd_complete` — incomplete first, stable within groups — and every add path clears the per-action pick afterwards), typed new picks go through `hgsd-create-and-add` with `new-prereq` (blank `target-field` skips the target write; `target-tiddler` still names the caller for AfterCreation rules) |
| `$:/tags/hypergsd/AfterCreation` | post-create extension point — tagged rules transcluded by the shared runner `hgsd-run-after-create` (modules/run-after-create.tid, $:/tags/Global) after EVERY creation: the modal (new-source=modal) AND create-and-add pickers (new-source=picker, calling-tiddler = the tiddler whose field receives the item). Contract vars `hgsd-new-title`/`hgsd-new-type`/`hgsd-calling-tiddler`/`hgsd-new-source` are `$let` into scope (plain tiddler transclusion inherits caller scope but DROPS extra <$transclude> attributes — those only reach procedures/widgets). No list-field pinning: navigation is not a member — each creation path navigates itself after the hook honouring new-action-navigate / new-project-navigate (the modal always for other types; pickers stay in place for them), so members are order-independent and no rule invalidates the invoking tree mid-chain. Members must read created-item data through ACTION attributes (invoke-time) — the calling tree renders before the item exists; the priorities default-priority rule is the reference. Shipped rules: panel-link + priorities default-priority — panel-link (main plugin) consumes the new-button's state stamp (hgsd-link-kind/-field/-type on $:/temp/gsd-new-state) and runs the shared hgsd-link-created write for modal creations, gated on source=modal (a cancelled modal leaves a stale stamp the picker path must ignore), a non-blank field and a type match; the contacts delegation rule it generalises is retired |
| `$:/tags/hypergsd/Ticklers/Shift` + `$:/tags/hypergsd/Ticklers/Alert` + members | shift-button tag lists (sub-plugin) — Shift is the panel set beside the tickler date, Alert the banner set; each member carries `days` + `label` + `tooltip` (+optional `class`), rendered by the shared `$hgsd.tickler-shift` widget (the Alert list's `list` field pins day → week; per-member visibility knobs under `$:/config/hypergsd/Ticklers/Shift\|Alert/visibility/`, the year member ships withdrawn) |
| `$:/tags/hypergsd/Capture` / `$:/tags/hypergsd/Review` + members | **sidebar tag lists** — members own the capture/review sidebars outright, rendered through hgsd-portions-core grouped by their numeric `Portion/<n>` tag (numbers only, no Top/Full bands; untagged members land in Portion/1; the review list ships 1-4 then 7-9 deliberately — 7 references/ticklers, 8 contexts/contacts, 9 the cleanup pair — leaving 5-6 free for later additions; portion numbers order numerically past 9). Capture: 1 the two defaults selects, 2 the common new-item buttons (action/project/reference — new-reference pins list-after new-project), 3 the rarer pair (contact/context), 4 the realm note. Review: 1 realm selection, 2 the dashboard link, 3 the action links, 4 the project links. Within-portion order is the engine's sortByList (the tag list's core-only `list` field first, member list-before/list-after pins, then engine registration order — the sub-plugin pairs in 7 and 8 ride engine order, no pin and no core anchor lives there); the Settings → Sidebar tab renders one `hgsd-visibility-list` draggable per tab (`bands="no"` — numeric Portion picker per row, no band options); hide writes `$:/config/hypergsd/Capture\|Review/visibility/<title>` (default show), gated per entry by the renderer. Buttons are single `<$hgsd.new-button>` invocations; members ship from whichever plugin owns the type, so an absent sub-plugin is a missing entry (a portion whose members are all absent never exists; an all-hidden one renders an empty div collapsed by `:empty`) |
| `$:/config/hypergsd*/visibility/*` (11 list .multids across main + sub-plugins) | per-dashboard list visibility + drag-order seeds — live, consumed by the dashboard tag loops (see §7) |

Control panel (`$:/tags/ControlPanel/SettingsTab` → HyperGSD): General
checkboxes + cleanup timeout; View placement radios; Dashboards grouping
checkbox + per-dashboard list tabs — 9 from main + Contact page from the
Contacts sub-plugin + Tickler dashboard from the Ticklers sub-plugin. Every draggable surface (list tabs, Panel and modal, Fragments,
the Sidebar tab) calls the one shared procedure `hgsd-visibility-list(tag-list,
visibility-base, item-template, portions, fold-visibility-base, bands)` (ui/components/visibility-list,
$:/tags/Global — Global because the control panel renders outside the ViewTemplate
chain): it wraps
core's `list-tagged-draggable` + `$:/core/ui/ControlPanel/Toolbars/ItemTemplate`
in the `$set config-base` the ItemTemplate reads, so the checkbox writes
`<visibility-base><item-title>` as show/hide and drag-reorder writes the
tag's `list` field; items carry `description` fields shown as the
muted hint line. Lists → Fragments tab (data-driven over the
$:/tags/hypergsd/Fragment/ root: ONE draggable per placement tag discovered
in the index — the closed Row pair plus every hosted Link family — under one
prompt and a dynamic tag-basis line; drag reorders within a placement, the
per-row placement select retags across placements (portion-picker mechanism,
one-prefix strip), every row carries a native tick box per type in the type
vocabulary writing $:/config/hypergsd/Fragment/type-hide/<member>/<type>
show/hide tiddlers (rows key on the item's type, the Panel placement on the
link target's — hgsd-panel-items derives linked-type per call), the plugin
ships the default matrix as seeds (all on Actions; none on Contacts/
Contexts; status/project-link/priority/trash/context-picker on Projects;
project-link on References — the globe is not a fragment), and no Portion
picker renders there); Panel and modal tab (same
mechanism over `$:/tags/hypergsd/PanelTemplate` +
`$:/tags/hypergsd/ModalTemplate` — visibility + drag-order for panel/modal
sections, under the panel position/layout radios); the Colours tab (own
$:/tags/hypergsd/Settings member, slotted after Sidebar —
transcludes `colour-manager`, editor always visible).

## 5b. Variables and ambient state

Ordered broadest → narrowest scope.

**Tiddler-backed global state** (survives save): realm system —
`$:/config/hypergsd/realm-selection` (ONE list field: full realm tag titles +
literal `no-realm` sentinel = "include realm-less"; missing = pristine =
all+sentinel, empty = nothing; written by the realm-selection component's
checkboxes/Select
all/none via action-listops — reads AND writes route through hgsd-realm-selection
($filter replace from the effective selection), so pristine renders every box
ticked and a first toggle materialises all±one; read by $hgsd.list's shown-realms/show-realmless
derivation — see Boilerplate: realm scoping for the contract),
`effective-realm`, `effective-context` (creation side,
separate vocabulary); UI state —
`show-completed/<tiddler>` and `show-completed/<dashboard page>` (lazy lists — $hgsd.toggle members default to the page-title form; the dashboard's completed pair passes explicit `…/actions@<page>` / `…/projects@<page>` states),
`edit-<field>-<tiddler>` (per-tiddler field-editor flag, deterministic titles),
`context-group` (the contexts view's grouped-by-project toggle),
`$:/state/popup/pick-<id>-<tiddler>` (picker
popups; prefix whitelisted by refresh guards); temps — `$:/temp/gsd-new-temp`
(modal working tiddler), `$:/temp/gsd-new-title` (modal title; separate tiddler
so keystrokes stay outside the modal refresh gate; deleted on submit, kept on
cancel like the main temp), `$:/temp/gsd-new-realm-name` (modal "new realm"
typed name; outside every OTHER refresh-gate prefix — the modal's own gate
carries a `[prefix[$:/temp/gsd-new-realm-name]]` run so the pill's title-warning
box live-updates per keystroke at the same chassis re-render the unscoped add-
run already costs on picker typing), `$:/temp/hypergsd/add-<id>-<title>` (per-tiddler
picker state; ids: contact/project/prereq), `$:/temp/hypergsd/NewContextName`, `$:/temp/gsd-list/<tiddler>-<title>`
(`$qualify`d collapse state).

**Global definitions**: the widget/procedure families above (§5).

**Ambient transclusion variable**: `age-in-days` — set by `Cleanup: completed items.tid`
(`$let age-in-days=-<N> days`) and read inside the transcluded `cleanup-actions` /
`cleanup-projects` lists (`!days:gsd_comp_date<age-in-days>`). The page also derives
`show-uncompleted-parent-items` (the config read hoisted out of cleanup-actions so
the archive button's loops share one source) and `archived-exclude-prefix` (`$:/GSD/`
or a never-matching sentinel from cleanup-archived-items — the cleanup lists' trailing
`:filter[!prefix<archived-exclude-prefix>]` is the sole gatekeeper for archived rows,
so their leading runs carry NO !is[system]). The cleanup lists break if transcluded
anywhere else. Also `listState` ($qualify name, scoped per
list), and tv-config-toolbar-{class,icons,text} in PageControls buttons.

**Archive/delete buttons** (`Cleanup: completed items.tid`): the page transcludes
members of `$:/tags/hypergsd/Cleanup/ArchiveButtons` in tag-list order. Each calls
`hgsd-cleanup-archive-button` with its eligibility filter, caption, hint and confirmation.
The same filter gates the button and selects the batch. Core contributes actions
and projects; References contributes references whose direct project is completed
and meets the page's age threshold, including already-archived projects. Archiving
the project alone never archives its references. Archived references disappear from
`GSD/References` but stay on the project page. The permanent delete buttons remain
limited to actions and projects, behind a closed disclosure.
archive renames each eligible item via core's `tm-rename-tiddler` (its relinker
follows list fields, so an open story tab tracks the renamed item). Core's
`unusedtitle` macro uses `$:/GSD/<title>` when free, or adds the first available
numeric suffix. The title lookup refreshes before each rename so it sees earlier
renames in the same batch. Existing tiddlers, plugin shadows and titles being
drafted are not used as destinations.
delete removes them permanently (`$action-deletetiddler`, one $action-confirm for
the whole batch — tm-delete-tiddler would prompt per texty item — plus the gated
$:/StoryList listops, since deletion has no relinker). Both operations read the
confirmation text from the button and evaluate the eligibility filter at click time.
Timestamps survive archiving because the batch wraps itself in
`$:/config/TimestampDisable` (getModificationFields reads it live per write): toggle
yes → rename loop → restore the PRIOR value (absent restores as empty = on; `yes`
stays `yes` for globally-disabled users). The rename's own relinker only covers tags
and list fields, so the loop relinks the GSD reference fields itself, inside the same
TimestampDisable window (the touched children stay unstamped too): gsd_prerequisites
via listops surgery (subtract old title, append new — membership semantics; the
dependant lookup is the hgsd-do-complete idiom) and, for projects, gsd_project on
child actions AND subprojects (a plain field match over the default source, so
already-archived children stay consistent too) — without the latter, the
stranded-open-actions cleanup filter stops resolving after a project is archived
(the archived parent keeps its tag and completion, so the filter matches through
the new title). Wikitext text links are NOT relinked (core limitation, same as
delete). Loop guards: `!is[system]` (no
re-archiving, and archived rows out of the delete loops), the age threshold, the
and the parent condition for actions only (completed subprojects of open projects
remain eligible).
Archived rows keep tags and completion fields, so every completed list elsewhere
carries `!is[system]` in its leading run (completed-action/project lists, project-view
completed-actions, the Contacts sub-plugin's contact-completed list); the delete
row fragment needs no change and stays available once archived rows are shown again.
Headless note: the rename handler lives in rootwidget.js, `platforms:["browser"]` —
cleanup-archive-test.js registers the same three-line handler on $tw.rootWidget.

**Widget/loop-locals**: `hgsd-titles`, `current-type`, `current-status`,
`target-tiddler`, the section chassis contract vars (`section-target`,
`section-type`, `section-mode`, `section-status-target` — set by view-body and
new-gsd-modal around their section loops; dual sections in ui/attributes read
them), `new-data-title`/`new-state` (modal's two temps),
`viewing-title` (dependants section: viewing title vs item),
`radio-name`, `edit-state-title`/`pick-tiddler-title`, `current-group`, `current-date`,
`final-*`/`raw-*` (modal submit), `realmTag`, `groupState`,
`caller` (new-button fallback chain), loop vars `listItem`-style:
`dependant`, `prereq-item`, `dependant-item`, `context-tag-item`,
`project-item`, `list-item`, `realmTag`.

**CSS/DOM contract**: classes `hgsd-interactive` (delegation scope),
`hgsd-list-collapse`, `hgsd-radio-group` (the attribute section's radio
list), `view-status`, `item-status`,
`hgsd-capture` + its bare `> div` groups (tag-driven section containers;
  `:empty` flip; orientation = `$:/config/hypergsd/panel-layout` via ONE
  transcluded display value — vertical stacks each group as a box,
  horizontal flattens the groups (`display: contents`) so all sections
  share `.hgsd-capture`'s single wrapping flow and the row itself wraps
  (a cramped group drops below, never hugs the right edge); panel and
  modal),
`gsd-list-item(-vertical|-title)`, `hgsd-sizer-select`,
`hgsd-plain-fieldset`; colours: the `hgsd-status-colours` dictionary (keys
`action-next|waiting|future`, `project-active|future`, each with `-border`)
is read DIRECTLY by the stylesheet's generated per-status rules (a `$list`
over the type tag's status sets emits one `.<type>-<status>` rule each,
neutral fallbacks for absent keys; a custom status is colourable by adding
`action-<word>`/`-border` keys) — consumed as per-class
`--pill-bg`/`--pill-fg` custom properties. The stylesheet is
2025-baseline: nesting, logical properties, clip-path, palette tokens,
inline styles hoisted to classes (.hgsd-toolbar/.context-view-template/
.hgsd-context-controls/.hgsd-completed-toggle(-hide)/.hgsd-new-hint/
.hgsd-tabledash*).

## 6. Behaviour notes

- **Frozen refresh**: every list/panel wraps content in `<$refresh subfilter=…>`
  listing exactly the tiddler sets that may wake it (type tags, its own state
  prefix, config prefix, the listState tiddler). Typing/search edits never
  re-render GSD UI; modifying a GSD item does. Deletions ARE admitted —
  the list engine's outer derivation gate carries `[!is[tiddler]]`,
  so a deleted item's row disappears on the next refresh cycle (the
  derivation-level admission also
  covers rows in still-frozen inner trees via the buster cascade).
- **Stack-frame budget**: the engine's recursion guard counts widgets (1000
  deep) while the browser stack counts JS frames, and a HyperGSD widget level
  is expensive in frames (gate attribute evaluation, refreshSelf cascades,
  per-row executes) — the raw "maximum call stack size exceeded" surfaces at
  widget depths of roughly 150–400, before the engine's friendly recursion
  error can trip. Measured (heavy-dashboard-bench, §7 of the bench script):
  dashboard chassis 100 deep / 4 gates on the deepest path (rows carrying a
  context tag run ~7 deeper than plain rows: the context pill is core's
  tag-pill invoked at tag-pill-BODY level — colour/icon cascades and the
  palette pointer ride call-site attributes; the body hop is load-bearing,
  it resolves palette sections into plain params, which attribute position
  cannot do, so two hops is the floor for a parity pill and the outer
  tag-pill hop was the only one spare; a core rename of the internal macro
  is caught by the bench's pill assertion),
  context page
  98 / 4 (the inline lists mount at a view-template slot BESIDE the panel
  body, so the panel stack does not sit above them), panel 67 / 1 — ≤67% of
  the advisory 150 budget. An engine list rendered from INSIDE a row fragment
  (~155–180) would breach it — unreachable through the data model today; mount
  such a list at a page slot instead.
  Safety rules live in Refresh gates: no \define in gate plumbing
  (its variable-substitution path is unguarded mutual recursion — a direct
  stack overflow); a whitelist admits only what the subtree READS, never a
  render-time write (write → change → gate opens → re-render is the loop);
  a self-referential whitelist does not error but silently OPENS the gate
  (the filter-recursion guard returns a marker string, which counts as a
  whitelist hit).
- **Future-items sweep** (`$hgsd.list` + config): the five dashboard lists pass
  future-items-sweep="yes"; when the config ($:/config/hypergsd/dashboard-future-project-items,
  show/hide) says hide, each realm branch
  appends :filter[get[gsd_project]get[gsd_status]else[active]match[active]] to
  its result — items under future (or non-active) projects are hidden from
  dashboards, parentless items always pass, and the guard reads gsd_status
  only (a completed-but-active parent still passes; its own gsd_complete
  filter governs completed items).
- **Realm set arithmetic** (`$hgsd.list`): global view = filter as-is;
  +exclude = `:intersection[all[tags]prefix[$:/GSD/Realm/]tagging[]]`;
  specific realm = `filter -[all realm-tagged] + [filter tag<realmTag>]`;
  no-realm-only = `-[all[tags]prefix[$:/GSD/Realm/]tagging[]]`
  (exact-tag negation `!tag[$:/GSD/Realm/]` is the wrong shape — realm-tagged
  items leak through and "no realm only" shows everything; same trap as
  `search:title` host scoping). The union branches evaluate the base
  `list-filter` ONCE into `all-titles` and enlist from the string in both
  legs. Results flattened to a
  bracketed titlelist string once, then rendered.
- **Event delegation**: one `<$eventcatcher>` per list/panel/modal region;
  all controls are raw `<input />`/`<button>` carrying `data-*` attributes.
  Plain inputs (not `<$radio>`) are required so `input:checked + span` CSS
  sibling selectors work; the `checked` attribute is emitted conditionally to
  dodge browser caching bugs.
- **Per-type status memory**: modal status buttons persist to `gsd_action_status` /
  `gsd_project_status`, restored when the user switches type back and forth;
  validated against `[enlist[next waiting future]match<status>]` /
  `[enlist[active future]…]` with defaults next/active.
- **Prerequisites**: add via picker (enter or ⊕), remove via `listops -subfilter`;
  completing a prerequisite promotes future→next dependants; the dependants
  section lists reverse dependencies with exact membership matching.
- **Contexts**: any tiddler tagged `GSD/Contexts` becomes a
  context (created from the Contexts dashboard or the modal type dropdown);
  context tiddlers show an inline next/waiting/future dashboard
  (view-body-context); contexts are excluded for contact/reference types;
  the Collect sidebar pins an "effective context" for new items; the context
  Inheritance rule harvests the caller's context tags directly — the same
  state-default + pick + caller-harvest shape as the realm rule.
- **Realms for new items**: Collect sidebar sets effective-realm; project/contact
  buttons inherit the parent's first realm tag; the modal offers "new realm"
  free-text creation. New items are tagged with the
  **union** of effective realm and the calling tiddler's realms; modal picker
  candidates follow the same union (§5).
- **Picker caching tradeoffs**: dropdown filters are variable-free for cache
  friendliness; missing contact/project targets render blank (`--`) instead of
  a fallback search. Drafts never appear as duplicates: both
  widget funnels (`$hgsd.list` all-titles, `$hgsd.pick` base-list-titles)
  exclude them with an inline `!is[draft]` on the candidates — never a per-list
  `-[is[draft]]` run, which sweeps the whole wiki per evaluation. Item filters
  carry no `all[tiddlers]` prefix: the default filter
  source carries the tag index (`wiki.each.byTag`), so a leading `tag[]` reads
  it directly while an explicit prefix forces a full-wiki scan plus
  `sortByList` (bypass filters — view-body-project, tickler-check,
  event-handler's dependant promotion — keep an inline `!is[draft]` of
  their own). Exception: the warning `hgsd-conditions` fields keep their
  `all[tiddlers]` — they are evaluated through `subfilter`, which passes
  its incoming source through (the tag-list member), so a leading
  selection operator is the source reset; a leading `tag[]` would filter
  the member and always return nothing.

## 7. Fine print (hand-verified; maintainer-reviewed)

- Dashboard list visibility/drag-order is LIVE: every dashboard
  renders `[[<tag>]] :and[tagging[]]` loops, ordered by the tag tiddler's
  `list` field (pinned for DashboardLists/ActionList/ProjectList) and gated
  per block by `$:/config/<ns>/visibility/<list-heading>` (else[show] default).
  The .multids seeds are real defaults — each block's `title:` line plus its
  `index: value` lines reassemble into the exact state-tiddler paths (a
  .multids loader property worth knowing: no trailing newline in values, but
  the gate trim[]s anyway). Main Dashboard: the two completed lists are
  Portion/Full members carrying their own $hgsd.toggle disclosure (each
  passing an explicit state — …/actions@<page> and …/projects@<page> —
  so they open independently), so no page-level markup or
  literal `-[[title]]` exclusions exist — their Settings drag position is
  inert (the Full band renders after every portion; only the in-band
  order follows the tag list). The waiting list is the sole Portion/2
  member (renders after Portion/1's members regardless of tag-list
  position). Every by-contact list is seeded hidden on the main dashboard
  (available in its Settings drag rows). The Actions waiting page shows
  the flat list in Portion/1 and, with Contacts installed, the by-contact
  list in Portion/2. ui/tags/HyperGSD/Lists/ContactAction + its
  multids are LIVE: the contact page's four lists (next/waiting/future/
  completed for the contact) are $hgsd.list blocks tagged with the hook
  (below).
- Portion layout (modules/section-portions): hgsd-section-portions (panel +
  modal) and hgsd-dashboard-portions (the nine dashboard pages are one-line
  calls; every page uses the plain default — the completed lists are
  Portion/Full members that SELF-toggle via $hgsd.toggle, and the chassis
  gate carries scoped show-completed runs to admit the in-member toggle
  writes); the two sidebar tabs call hgsd-portions-core directly (numbers
  only — no member carries a band tag, so the band gates render nothing;
  .hgsd-sidebar-portions stacks one div per portion). Portion/N slots sit
  side by side (.hgsd-capture row for panels/modal, full-width
  .hgsd-portion-columns for dashboards); the two band slots bracket the row
  as plain block siblings — Portion/Top spans before it, Portion/Full after
  it (band gates chain the limit INSIDE the :and run — `:and[tag<X>limit[1]]`;
  a `:and[tag<X>]limit[1]]` shape closes the run early, leaving limit[1] to
  parse as orphan titles that union in — band divs render empty-but-present
  on unclaimed tag lists); a portion exists the moment a member claims it;
  untagged members land in Portion/1 (routed by a separate untagged loop —
  else[<variable>] does not parse); order numeric — nsort on the stripped
  portion numbers. Settings: the visibility-list
  draggable's item template (ui/components/portion-item-template wraps the
  core row + the shared ui/components/portion-picker) retags the member
  (drops its other portion tags, adds the choice; options = the two bands
  bracketing every number from 1 through next-free, including unused portions — numeric
  only where the host passes bands="no" (the sidebar tabs), which also
  swaps the picker tooltip and the tag-basis sentence to the numbered
  wording; next-free
  is MAX-BASED — one past the highest number in use, seeded with the
  implicit Portion/1 as a plain run AFTER the :and enumeration (a seed
  before it is wiped — :and replaces the accumulator; a count-based form
  ignores the implicit 1, so an all-untagged tag list offers no number past
  1, and a gapped tag's next-free duplicates an in-use number and vanishes))
  so a fresh portion is always one pick away; the append run is deliberately
  UNPREFIXED — a + run replaces the accumulator with its own output, and a
  +[list[...]] strips every tag from the member instead of appending.
- Section visibility/order is tag-driven and live: panel and modal render
  `tagging[$:/tags/hypergsd/{Panel,Modal}Template]` in two portion loops
  (one loop per distinct Portion/N tag in use — a portion exists the moment a
  section claims it; untagged sections land in Portion/1; order numeric via
  the strip/nsort/re-prefix in the chassis loop), guarded by
  `$:/config/hypergsd{Panel,Modal}/visibility/<section>` (`else[show]`).
  Panel defaults: Portion/1 stacks Complete, Status and Priority; Portion/2
  keeps Project, Depends on and Pre-requisite of; Portion/3 holds Contact
  and the tickler fields; Portion/4 holds Convert. The modal keeps Type,
  Status, Project and Realm in Portion/1, with Contact, Context and tickler
  fields in Portion/2.
  Order single-sourced in each primary tag tiddler's `list` field (drag
  writes an override); a container hugs its content (`width:fit-content`) and
  empty groups collapse via `:empty` (groups are bare `> div`s; orientation
  is the `$:/config/hypergsd/panel-layout` setting via one transcluded display
  value: vertical stacks groups as boxes, horizontal flattens them
  (`display: contents`) so all sections share `.hgsd-capture`'s single
  wrapping flow; the group row also wraps, so a cramped group drops below).
  Panel chassis is a styled `<fieldset class="hgsd-panel-fieldset">` (border
  box; revert option in Panel chrome). A checked completion control fades
  the whole panel to 76% opacity and 50% greyscale, unchanged by hover or
  keyboard focus (CSS only, palette-independent; a hidden completion section
  leaves the panel unchanged). Modal Attributes is a
  `<fieldset class="hgsd-modal-attributes">` + visible legend. The status
  buttons have their own named group on every surface. Third-party sections need only the membership tag (+ optional
  Portion/N, /Top or /Full) — spacing/resets inherit from container rules
  (labels flow natively) (documented in readme "Extending HyperGSD").
- Status system: HARDCODED in `hgsd-status-set/-default` (modules/status-sets,
  Global) — the function bodies carry the literals
  (`[<type>match[action]then[next waiting future]split[ ]]` etc.), zero
  tag list reads per call, and the colour loop iterates `[[action]]
  [[project]]` directly. Replacement = shadow the whole status-sets tiddler
  (same title, Global tag, both function names, label/glyph procedures
  re-shipped); the type gate carries a status-sets prefix run so a
  replacement re-renders frozen panels, modals and rows live. The shared
  status button component renders one loop over
  the set (memory field computed as `gsd_<type>_status`; labels/glyphs fall
  back to the word/first letter when lingo keys are absent), the validations
  and per-type modal cascades are type-generic, view-body's type computation
  is the tag list intersection, and the pill colour classes are generated per
  status from the dictionary. `\function` list returns +
  `[function[fn],[param]]` calls carry the sets (the round-bracket `[(var)]`
  retrieval is unnecessary). Per-status dashboard lists/sections remain the
  shipped five (opt-in via the list tag lists for replacement statuses).
- The sidebar tab is Capture (`$:/tags/hypergsdCapture`), owned outright by
  the $:/tags/hypergsd/Capture member list (§5a).
- $:/tags/hypergsd/Lists/ContactAction (tag tiddler ships from the
  SUB-plugin): GSD5's contact-page list hook — LIVE. view-body-contact
  renders the tagged $hgsd.list blocks (next/waiting/future/completed for
  the contact; list field pins the order, completed excluded from the loop
  and transcluded inside the show-completed reveal, Dashboard pattern).
  Per-block visibility at
  `$:/config/hypergsd/Lists/ContactAction/visibility/*` (seeded show via
  contact-action-list.multids), editable on Settings → Contact page (the
  sub-plugin ships a `$:/tags/hypergsd/Settings/List` tab; caption key
  Settings/Pages/Contacts/Caption). Realm scoping and grouping support
  arrive free via the engine.
- The References dashboard has no bespoke grouping machinery: its list
  (references-list) passes `group-select="yes"`/`sort-select="yes"`, so
  grouping and sorting live in the standard view strip (view state at
  `$:/config/hypergsd/list-view/GSD/References/References`).

Intentional:
- Dashboard page titles are user-facing (`GSD/…`, linked by plain title from
  the sidebar and buttons); filenames match the last title segment by design,
  so the filename=title rule deliberately does not apply to them.

## 8. Divergence from GSD5

Written after §1–7; comparative mapping, sourced from the documentation
tiddlers plus both codebases.

| Dimension | GSD5 | HyperGSD |
|---|---|---|
| Item identity | `gsd_type` field | `$:/GSD/Action\|Project\|Contact\|Reference` tags (C-level tag index; "100% tags") |
| Realms | `gsd_realm` field + `$:/currentRealm` ("all" default) | `$:/GSD/Realm/<name>` tags + `$:/config/hypergsd/realm-selection` (multi-select set + `no-realm` sentinel; pristine=all; realm-less inclusion orthogonal); realms creatable in-modal |
| Contexts | gen-1 `gsd_type[context]` vs gen-2 "any tag" tension | explicit opt-in `GSD/Contexts` (the dashboard is the tag list); per-context view template + dashboard; excluded for contacts/references |
| Dependencies | `gsd_action` (single) | `gsd_prerequisites` list + picker + promotion + dependants section + panel-link stamp |
| Contacts | `gsd_contact` field (34 sites) | same field, deliberately single; "new contact from action" auto-assigns |
| Rendering | gen-1 JS widgets; gen-2 `$gsd5.*` + dynamic `$:/tags/GSD5*` shadow-tag loops | `$hgsd.*` wikitext widgets; dashboard/list/section composition tag-driven (Lists/*, Panel/ModalTemplate, Capture, Review, ContactAction hooks) |
| Refresh | default widget refresh | `<$refresh>` freeze wrappers + whitelists; invisible to CPU until GSD item changes |
| Events | one widget per checkbox/radio | 1 `<$eventcatcher>` per region + raw `<input />`/`<button>` + `data-hgsd-*` contract |
| Status controls | GSD5 `<$radio>` widgets | shared `$button` group with `aria-pressed` and native `focusgroup` |
| Completed items | always rendered | lazy "show completed" toggles (Dashboard, project/contact view templates) |
| Comments | terse What-one-liners | fully rewritten; Why-only convention (engine gotchas and design decisions survive, narration and change-log residue are gone — history lives in this map) |
| Item-row hooks | `$:/tags/GSD5ListItemPrefix/Suffix` (11+ tag system) | `$:/tags/hypergsd/ListItem/Prefix`+`/Suffix` via `\procedure hgsd-item()`; fragments are ordinary tagged tiddlers (complete/status → Prefix; comp-date/note/realm/delete → Suffix — realm is the outside-selection globe fragment); ordering = tag-tiddler `list` field first (Suffix ships one pinning comp-date→note→realm→project-link→delete), per-placement visibility $:/config/hypergsd/Fragment/Row/<placement>/visibility/<title> plus ENGINE type suppression — $:/config/hypergsd/Fragment/type-hide/<full member title>/<type> reading hide skips the fragment on that type's rows (hgsd-item's loops gate on both; the Settings → Fragments block is data-driven over the root, with a placement select and one native tick box per type), unlisted append alphabetically; the four row-rendering refresh gates carry `[prefix[$:/tags/hypergsd/ListItem]] [tags[]prefix[$:/tags/hypergsd/ListItem]]` so fragment/tag-tiddler ADDITIONS and edits re-render frozen views live (removals ghost until next refresh — a deleted tiddler matches no whitelist run, same as item deletion, §7); row alignment is container-owned (`.gsd-list-item` and `.hgsd-sizer-droplist` both `align-items: center`, so combined rows — prereq/dependants, panel value lines — never stretch; fragments carry no alignment CSS) |
| `$:/tags/hypergsd/Fragment/` placements + members | **the fragment root** — three placements, each a tag list under it: Row/Prefix and Row/Suffix (hgsd-item's loops around the title link) and Panel (`hgsd-panel-items(linked-tiddler)` placed after the value link by every host: pick-field's set state between value link and change button, the prereq/dependants rows, the sub-project pick — panel-tag overrides the family for an exotic host); the Panel placement ships no members (the cross-realm globe is host-rendered via hgsd-realm-warning); members get their placement scope intact (rows: currentTiddler = the item; links: linked-tiddler = the target); membership = the switch, order via each tag list's list field, per-member visibility $:/config/hypergsd/Fragment/<family>/<placement>/visibility/<title> (derived from the tag); every gate carries `[prefix[$:/tags/hypergsd/Fragment]] [tags[]prefix[$:/tags/hypergsd/Fragment]]`, so family tag-list edits live-refresh everywhere rows already did; ships the realm globe as TWO members (ui/link-items/realm-action + realm-project, gating in hgsd-realm-warning — one placement tag per member) |
| Panel | two columns (GSD5PanelCore + GSD5PanelPlugin hook) | Portion/N + Top/Full bands, one shared chassis (modules/section-portions) across panel/modal/dashboards; placement toggle above/below per type; orientation toggle stacked/flowing via stylesheet-transcluded `$:/config/hypergsd/panel-layout`; Settings Portion picker; prereq/dependants sections |
| New-item flow | modal with type+title (status side-effects) | modal + type/status/project/contact/context/realm pickers, per-type status memory, keyboard submit/cancel, cancel-preserves-temp; inheritance = `$:/tags/hypergsd/Inheritance` rules at creation (informal-tags default, realm, contexts' context-tags; field values are the sections' — the temp pass-through copies render-time fields, mid-submit mutation never reaches it) |
| Pickers | flat `<$select>` dropdowns w/ dynamic filters | `$hgsd.pick` searchable popup (optgroups, current-project-first, extended search); cacheable static filters; blank-on-broken-link tradeoff |
| Deletion | core delete + refresh | no delete listener → ghost rows until refresh/next edit (deliberate) |
| Ticklers | subplugin (`gsd_tickdate`) | re-shipped as plugins/hypergsd-ticklers: `gsd_tickler_date` + `gsd_tickler_repeat_days`, wikitext check policy, browser trigger at startup/hourly/midnight; GSD5's rollover bug fixed; firing is non-destructive (date never removed, due-day-or-overdue alerts, once-per-local-day re-raise); date arithmetic is core filters (`format:date[TIMESTAMP]`→`add`→`format:timestamp`), the quick buttons are advance buttons on the date section (+d/+w/+m, +y withdrawn), the `gsd_tickler_date_history` ledger appends on every date write; the alert day is a local-date string compare (stored date part vs `<<now YYYY0MM0DD>>`) so alerts fire from local midnight in every timezone, with a dedicated self-rescheduling midnight run in the trigger |
| Namespace | `$:/config/gsd5/*`, `$:/tags/GSD5*` | `$:/config/hypergsd/*`, `$:/tags/hypergsd*`, `$:/state/hypergsd/*`; stragglers: CamelCase state titles (see §7) |
| Dashboards | plain titles (Dashboard, Contacts…) + Table Dashboard via plugin | `GSD/` title prefix; no table dashboard variant ships; Contexts dashboard added |
| Colours | per-status CSS tiddlers | `hgsd-status-colours` dictionary + generated per-status stylesheet rules (the colour-manager/PaletteManager editor still edits the dictionary) |
| Legacy compat | — | none left (no `$gsd5.*` wrappers, no `gsd5-colour` define) |
| Migration path | — | migration tiddler: tag bulk-add via Tiddler Commander, gsd_action→gsd_prerequisites copy button, optional field cleanup (`gsd_type`, `gsd_realm`, `gsd_context`, `gsd_action`) |

Performance rationale (showcase): event delegation, pure-HTML rendering,
strict index lookups, frozen refresh triggers — decoupling GSD UI from the
global refresh cycle so large wikis keep actions forever without lag.

### Localisation
Every user-visible string lives as a `$:/language/hypergsd/*` shadow in
`language/en-GB/*.multids`, one file per feature family (Settings, Sections,
Convert, Lists, Dashboards, Toolbar, Sidebar, NewItem, Widgets); the Contacts
sub-plugin contributes keys to the same namespaces from its own `language/` folder
and reuses main keys for identical texts. Consumers: `lingo-base` + `<<lingo>>` in
transcluded tiddlers, full-path transclusions in Global-tagged files and attribute
position, filter-side pieces via `:map[get[text]]` and `{title}` operands (see
Localisation for the full recipe and traps). Convert fragments carry
lingo KEYS in their warning field. Translations wait on upstream bundled sub-plugins
(TiddlyWiki5 PR #8957, targeted v5.5.0).

### List grouping
$hgsd.list's grouped branch (used by 8 call sites — seven group-by="gsd_project",
one group-by="gsd_contact"):
group headings are LINKS to the project (the group value is a project title;
the no-field fallback group, "No group" ($:/language/hypergsd/Lists/NoGroup),
stays unlinked plain text, always last); the trailing fallback container is
gated as a whole (no empty div renders). The engine sets `hgsd-grouped`
(true/false) around both branch
families; flat rows carry only the project-link suffix icon
(tooltip = project title); hgsd-grouped
stays set by the engine as a documented fragment contract. Its gate reads
"false" — absent (pick fields and other non-engine callers) means suppressed.
List headings reuse `hgsd-new-button-<type>` procedures through the existing
`add-button` slot. Quote the call (e.g. `add-button="<<hgsd-new-button-action waiting>>"`)
so the heading invokes the procedure with its arguments and defaults intact.
Shared action and project dashboard members supply their own buttons regardless
of which dashboard renders them. The completed lists pass `gsd-complete="true"`
through the same modal. The waiting-by-contact list offers a waiting-action button;
the other by-contact lists, ticklers and projects without next actions do not.
Project/contact/context views bind `hgsd-new-project`, `hgsd-new-contact`,
`hgsd-new-context` and/or `hgsd-new-realm` around their lists. The buttons
forward these values to `$hgsd.new-button` without inspecting the caller's
type or changing the creation-time inheritance rules. The References
sub-plugin's `hgsd-new-button-reference` uses project and realm; the References
dashboard sets neither. The prior procedure names remain compatibility wrappers.
Traps: (a) an <optgroup> tag without its
closing `>` makes the attribute scanner absorb the following <option> tag as
attributes, so the select offers only its descending options (fakeDOM option
counts catch it: assert optgroup children, not descendant options);
(b) `:and[<var>…]` resurrects empty pipelines — filterrunprefix and.js
pushTop's the operand output and a <var> first-operator ignores the input
iterator, so `[items-without-field] :and[<flag>match[x]]` yields ["x"] — use
`:filter[<flag>match[x]]` (input-driven) like the parents-param guard;
(c) re-run the full battery after any string change — expectations embed
rendered strings, and live user edits to plugin language files surface here
as stale expectations.
