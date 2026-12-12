# HyperGSD

**HyperGSD** is a family of plugins for [TiddlyWiki](https://tiddlywiki.com/) to help you _Get Stuff Done_ in _Hypermedia_. It combines David Allen's [Getting Things Done](https://joecotellese.com/posts/getting-things-done-book-summary/) workflow with TiddlyWiki's tagging and linking, so your tasks can live inside an all-in-one personal wiki. A dedicated wiki works too.

> **Looking to use HyperGSD?** Visit **[superuser-does.github.io/hypergsd](https://superuser-does.github.io/hypergsd/)**. The wiki holds the documentation, and each plugin can be installed from there by drag and drop. This README covers the development repository.

## Features

* **Actions and projects.** Actions can depend on other actions, in both directions. Projects hold actions and other projects.
* **Realms.** Tags in the `$:/GSD/Realm/<name>` format (Personal, Professional) split your items into domains. Items with no realm appear in every realm view.
* **Capture and Review.** Collect actions from the Capture sidebar tab; the new-item modal sets the type, status, project, contact, context and realm before creation. Work through what you captured on the Review tab's dashboards, including cleanup dashboards for stale items. Every dashboard section is a tiddler on a tag list, so sections can be added, removed and reordered, and which sections ship is configurable from the control panel.
* **Quick pickers.** Projects, contacts, contexts and prerequisites are set through type-to-search pickers. Type a title that does not exist and press <kbd>Enter</kbd>, and the tiddler is created and linked in one move. The way these interact, as well as project dependencies, are what inspired the "Hyper[media]" moniker.
* **Speed on large wikis:**
   - Dashboards are wrapped in refresh gates (via [Saq Imtiaz's refresh.js](https://gist.github.com/saqimtiaz/e9611a5dd37ac247fc16aa3d4dfb3e23)) that block global updates while you type or search
   - Each list handles its clicks through a single event catcher
   - Item types are tags, so every lookup runs on TiddlyWiki's tag index
   - Completed actions on project and contact pages load on demand.
* **Extensibility.** Most UI elements are transcluded from  tag lists, and the same methods can be used for your own sub-plugins without a single tiddler override. See the _HyperGSD API_ tiddlers on the wiki for more.

HyperGSD re-architects and greatly expands Roma Hicks's [GSD5](https://gsd5.tiddlyhost.com/) plugin, and is part of a line of "GSD" plugins for TiddlyWiki going back to the mid-2000s (including [mGSD](https://mgsd.tiddlyspot.com/), [mGSD1](https://mgsd1.tiddlyspot.com/) and [d-cubed](https://dcubed.ca/Welcome_to_d-cubed.html)).
GSD5 users can bring their data across to HyperGSD: just import the [migration guide](https://superuser-does.github.io/hypergsd/#Migrating%20from%20GSD5%20to%20HyperGSD) into your GSD5 wiki.

## Sub-plugins

Each sub-plugin needs the main plugin installed.

| Plugin | Purpose |
| --- | --- |
| `hypergsd-contacts` | Contacts may be people, organisations or even animals. One contact per action, by design |
| `hypergsd-contexts` | Contexts are about the context an action or project is executed in. They are ordinary tiddler tags that you can apply to any tiddler. The tag itself should in turn be tagged with `GSD/Contexts` |
| `hypergsd-priorities` | Priorities with configurable names and colours |
| `hypergsd-references` | Reference material linked to your items, linked on project pages |
| `hypergsd-ticklers` | Dated reminders with repeat intervals, raised as banner alerts |
| `hypergsd-trashbin` | Sends completed items to kookma's [Trashbin](https://github.com/kookma/TW-Trashbin) instead of deleting them |

## Development

### Add a creation button to your own list

Use the existing `add-button` slot. For example, this lists incomplete waiting actions and gives the heading a **+** that opens a new waiting action:

```html
<$hgsd.list
  list-heading="Waiting actions"
  list-filter="[tag[$:/GSD/Action]gsd_status[waiting]gsd_complete[false]]"
  add-button="<<hgsd-new-button-action waiting>>" />
```

Keep the quotes around the call so TiddlyWiki evaluates it in the heading. Use `<<hgsd-new-button-action>>` for a next action, or pass `waiting` or `future`. `<<hgsd-new-button-project>>` defaults to active and accepts `future`. The Contacts and References plugins provide `<<hgsd-new-button-contact>>` and `<<hgsd-new-button-reference>>` respectively.

The same button works on any page. Project, contact and context views supply their own defaults. If your dashboard should preselect a project, wrap its lists in `<$let hgsd-new-project="House renovation">…</$let>`. Action and project buttons also accept scoped `hgsd-new-contact`, `hgsd-new-context` and `hgsd-new-realm`; reference buttons use project and realm. Only buttons inside that scope use those defaults. A scope changes what the button preselects, not which rows the list shows.

### Build the site

The main wiki lives in the `editions/site/` edition. TiddlyWiki automatically loads every folder under a wiki's `plugins/` directory, so both scripts below stage a copy of the root `plugins/` into `editions/site/plugins/` (gitignored) before doing anything:

```
npm install
npm run serve        # serve the wiki at localhost:8080: documentation and plugins together. Not recommended to edit directly from this
npm run build:site   # build a single-file wiki into output/
```

`npm install` will install the pinned version of the `tiddlywiki` package. GitHub Pages will deploy the single-file build to the site above on most _relevant_ pushes to `main`; each build ships `plugins/` from the latest `v*` tag, so documentation deploys immediately while the plugin code the site carries advances only on a tag push.

The plugin library is built by a separate build-only edition, `editions/plugin-library/` (see `editions/README.txt`), deployed at `/library/pluginlibrary.html` by the same workflows.

### Repository layout

- `plugins/` is the canonical source of the plugin family: the main plugin plus one folder per sub-plugin.
- `editions/site/tiddlers/` is the showcase/documentation wiki's own content. Edits to these will update the static documentation site hosting HyperGSD, without advancing the shipped plugin code.
- `editions/plugin-library/` builds the plugin library; `editions/site/plugins/` is a generated copy, never committed.

### Verifying

⚠️ Note that all the tests were written by AI and never evaluated. The real testing process is manual verification from being a daily user. The below is likewise AI-written.

```
npm test                 # the headless battery (tests/run-all.js)
npm run bench            # the benchmarks (baselines and results in tests/)
```

The battery runs one node process per `*-test.js` file, under `TZ=UTC` because the date-sensitive harnesses compare stored UTC dates with the calendar date, and aggregates the exit codes. `node tests/run-all.js <substring>` narrows the run. The fixture wikis in `tests/` symlink this repository's `plugins/`, so the battery tests the source tree rather than a wiki's copies; the standalone kookma Trashbin symlink comes from a wiki folder outside this repository.

Wiki-test cases (`tests/wiki-tests/*.tid`, after upstream TiddlyWiki's own suite) hold fixtures, an `Output` section, an `ExpectedResult` section and an optional `Actions` section, separated by `+` lines. The runner resets fixtures between cases, renders through the standard Global import chain, runs the actions and refreshes, then compares. Derive the expected HTML with `node wiki-tests.js --show <case>` (or `--show-after` for post-action state), VERIFY it is semantically right, then freeze it into `ExpectedResult`. Run the whole battery after any change: expectations embed rendered strings, so wording changes surface as stale expectations.

## Licence

Unless otherwise mentioned, everything is licensed under the [Apache Licence 2.0](https://www.apache.org/licenses/LICENSE-2.0) (Copyright 2026 Ioannis Anthymidis).

Exceptions:

* The main HyperGSD plugin derives from Roma Quintin Hicks's [GSD5](https://gsd5.tiddlyhost.com/) (MIT; the notice is retained in the main plugin's licence tiddler).
* HyperGSD Trashbin depends on Mohammad Rahmani's [Trashbin](https://github.com/kookma/TW-Trashbin) plugin (MIT licence)
* HyperGSD Ticklers ships a [Lucide](https://lucide.dev) calendar icon by Cole Bemis (MIT). It was almost entirely rewritten from the original GSD5 Ticklers plugin.
