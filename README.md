# HyperGSD

**HyperGSD** is a family of plugins for [TiddlyWiki](https://tiddlywiki.com/) to help you _Get Stuff Done_ in _Hypermedia_. It combines David Allen's [Getting Things Done](https://joecotellese.com/posts/getting-things-done-book-summary/) workflow with TiddlyWiki's tagging and linking, so your tasks can live inside an all-in-one personal wiki. A dedicated wiki works too.

> **Looking to use HyperGSD?** Visit **[superuser-does.github.io/hypergsd](https://superuser-does.github.io/hypergsd/)**. The wiki holds the documentation, and each plugin can be installed from there by drag and drop or as a full edition. This README covers the development repository.

## Features

* **Actions and Projects**<br>Actions can depend on other actions, in both directions. Projects hold actions and other projects.
* **Realms**<br>Tags in the `$:/GSD/Realm/<name>` format (Personal, Professional) split your items into domains. Items with no realm appear in every realm view.
* **Capture and Review**<br>Collect actions from the Capture sidebar tab; the new-item modal sets the type, status, project, contact, context and realm before creation. Work through what you captured on the Review tab's dashboards, including cleanup dashboards for stale items. Every dashboard section is a tiddler on a tag list, so sections can be added, removed and reordered, and which sections ship is configurable from the control panel.
* **Quick pickers**<br>Projects, contacts, contexts and prerequisites are set through type-to-search pickers. Type a title that does not exist and press <kbd>Enter</kbd>, and the tiddler is created and linked in one move. The way these interact, as well as project dependencies, are what inspired the "Hyper[media]" moniker.
* **Speed on large wikis**
   - Dashboards are wrapped in refresh gates (via [Saq Imtiaz's refresh.js](https://gist.github.com/saqimtiaz/e9611a5dd37ac247fc16aa3d4dfb3e23)) that block global updates while you type or search
   - Each list handles its clicks through a single event catcher
   - Item types are tags, so every lookup runs on TiddlyWiki's tag index
   - Completed actions on project and contact pages load on demand.
* **Extensibility**<br>Most UI elements are transcluded from  tag lists, and the same methods can be used for your own sub-plugins without overriding a single tiddler. See the _HyperGSD API_ tiddlers on the wiki for more.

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

### Repository layout

- `plugins/` is the canonical source of the plugin family: the main plugin plus one folder per sub-plugin.
- `editions/site/tiddlers/` is the showcase/documentation wiki's own content. Edits to these will update the static documentation site hosting HyperGSD, without advancing the shipped plugin code.
- `editions/plugin-library/` builds the plugin library.

### Running HyperGSD

The main wiki is in the `editions/site/` edition. TiddlyWiki loads the plugins directly from `plugins/` during development, and from a Git tag for releases. As such, as we can update the documentation on `main` without publishing development versions of the plugins.

Run `npm ci` to install the pinned TiddlyWiki version. Then, to build/run HyperGSD's wiki:

| Task | Working tree | Release |
|---|---|---|
| Serve the site _(best for documentation edits)_ | `npm run serve:site:dev` | `npm run serve:site:release` |
| Serve the plugin library | `npm run serve:library:dev` | `npm run serve:library:release` |
| Build the site | `npm run build:site:dev` | `npm run build:site:release` |
| Build the plugin library | `npm run build:library:dev` | `npm run build:library:release` |
| Build both | `npm run build:all:dev` | `npm run build:all:release` |

The site runs at <http://localhost:8080/>.
Both site commands serve the working copy of the wiki and save edits to `editions/site/tiddlers/`. The only difference is the way the HyperGSD plugins are sourced.

The library runs at <http://localhost:8081/library/pluginlibrary.html> and is intended for TiddlyWiki's plugin installer, not direct browsing.

If you edit plugin files directly on disk, restart the development server and refresh your browser to see the changes (at least, until [#9806](https://github.com/TiddlyWiki/TiddlyWiki5/pull/9806) is merged upstream).


### What goes into a `release` build

| Component | Source |
|---|---|
| Site documentation | `HEAD` |
| Site configuration | `HEAD` |
| Build scripts | `HEAD` |
| HyperGSD plugins | Selected release tag |
| HyperGSD plugin library entries | Selected release tag |
| Third-party plugins in the site and library (Relink and Trashbin) | `HEAD` of `editions/site/tiddlers/` |
| Third-party plugin in the library only | `HEAD` of `editions/plugin-library/thirdparty/` |

The browser assembles the [downloadable editions](editions/README.md) within the browser, from the plugins loaded in the wiki you're running.

GitHub Actions uses a clean checkout of `HEAD`. Local release builds use the scripts and edition configuration in your working tree, but take documentation and third-party plugins from `HEAD`.

By default the build selects the highest `vX.Y.Z` tag reachable from `HEAD`, including point releases.
To build an older plugin family with current documentation, use `npm run build:all:release -- --tag v0.14.0`.

To make a new release, commit and push the release changes to `main`, then run `git tag vX.Y.Z` on the release commit and `git push origin vX.Y.Z`, replacing `X.Y.Z` with the version number. GitHub Actions builds the site and library from that tag and attaches the plugin files to a draft release.

The `single-file` target in `editions/site/tiddlywiki.info` writes a self-contained `index.html` for offline use. The library builds into `library/` alongside it. Development builds go to `output/dev/`. GitHub Pages publishes just `output/release/`.

### Verifying

⚠️ Note that all the automated tests were written by AI and never evaluated. The real testing process is manual verification from being a daily user.

Run `npm test` from the repository root to check your changes. The tests run without a browser, so it's worth trying out the changes in the wiki too.

If you're working on ticklers, for example, `node tests/run-all.js tickler` runs just the tests with `tickler` in the filename. Run `npm test` again before committing. Some tests check the exact wording of buttons and labels, so even a change to the text can affect tests elsewhere.

To see how a change affects performance, run `npm run bench`. You'll find the benchmarks and results in `tests/`.

The test wikis link directly to the plugins in `plugins/`, so you don't need to build the site first. The link to kookma's Trashbin points outside this repository. If you're working on another machine, you may need to point it at your own copy.

#### Writing a wiki test

Some tests are themselves tiddlers. Have a look at [next-action-list.tid](tests/wiki-tests/next-action-list.tid) for an example. Each file contains the tiddlers needed for the test, separated by a `+` on a line of its own.

The test renders the wikitext in `Output` and compares the resulting HTML with `ExpectedResult`. If you include an `Actions` tiddler, the test runs those actions and refreshes the output before comparing it.

To see the HTML for this example, run `node tests/wiki-tests.js --show next-action-list`. Check that it shows what you intended before copying it into `ExpectedResult`.

## Licence

The HyperGSD plugin family is licensed under the  [Apache Licence, Version 2.0](https://www.apache.org/licenses/LICENSE-2.0) (Copyright 2026 Ioannis Anthymidis), except where otherwise noted.

See the Licence tiddler at `editions/site/tiddlers/Licence.tid` for  exceptions and included third-party plugins. For plugin-specific licence notices, see the `plugins/<relevant plugin>/licence.tid` file in each plugin's directory.
