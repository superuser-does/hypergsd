---
name: my-tiddlywiki-preferences
description: Use when writing TiddlyWiki code or documentation.
---
# Language and naming

- British English everywhere — docs, UI strings, comments, commit messages.
- Technical reference pages describe conventions and behaviour in declarative prose, with short examples. Imperatives belong in instructions, not in reference material. Avoid rhetorical questions and feature-article openings.
- UI strings short and in sentence case.
- Name the mechanism, never a metaphor — "outer derivation gate", not "the bouncer".
- **No abbreviations** in variables, parameters, procedures and widget attributes — `effective-realm` not `eff`, `realm-source-tiddler` not `rt`, `base-list-titles` not `lf-titles`. Exception: well-known plugin/domain terms (e.g. `gsd`).

# Workflow

- **Plans before builds**: agree the scope before implementation. Once approved, carry it through and verify it without asking again for routine steps.
- **Versioning**: releases are `X.Y.0`; the in-flight working version is `X.Y.1`. Never bump or edit version numbers yourself — versioning is entirely the user's move; the scheme here is context for reading versions, not an instruction to change them.
- **Park, don't delete**: when a shipped plugin member stops being used on a surface, untag it from the page/tag list rather than deleting the tiddler — external references by title (user overrides, visibility configs, lingo keys) keep resolving.
- **Recommend changes only** for `README.md` anywhere in the repository and for human-written pages. Check the tiddler header: both `creator` and `modifier` must be populated to mark a page as human-written. Never edit these files directly.
- **Other repository files**, including unsigned site tiddlers and `readme.tid`, follow the agent's current editing permissions. When edits are authorised, do not ask again just because a file is in `tiddlers/`. Ask before changing live wiki content outside the repository.
- **Never tick items off the user's own task list** — completing a GSD action (stamping `gsd_complete`/`gsd_comp_date`) is the user's move, even after they verify the work.
- **Preserve local overrides.** A plugin supplies a shadow; a real tiddler at that title overrides it. Ask before removing an override, even if it looks out of date. Its tags or order may be deliberate.
- **Users don't know CSS**: prefer markup-level/native mechanisms over new stylesheet rules; when the markup can do it, delete the rule.
- **Prefer wikitext syntax over its HTML equivalent** wherever both exist — `//text//` over `<i>`, `''text''` over `<b>`/`<strong>`, `~~text~~` over `<sub>`-style charades. Reach for HTML elements only when wikitext cannot express the structure (and even then, prefer a core class over custom CSS).
- Benchmarks are always welcome — run them when a performance question appears.

# Comments

- Comments describe the current state of the code only — no historical notes, bug narratives or "was fixed" stories.
- Why-only content, never a what-narration of the adjacent code.
- **One line per comment** — no wrapping at 80 columns; break a comment across lines only when the break itself means something.
- **HTML comments only** (`<!-- ... -->`) for documentation; NEVER JavaScript-style comments (`/* ... */`, `//`) inside `.tid` files.
- Place comments outside widget tags (e.g. before `<$let>` or `<$list>`) or within dedicated whitespace-trimmed blocks — never inside filter expressions or widget attribute blocks.

# Tiddler formatting

- Always leave a newline after headings (`!`, `!!`, `!!!`). Always leave a newline before the START of a list block (lines starting with `#`, `*`, `;`, or `:`), but NEVER between individual list items. **List items run on ONE line — never hard-wrap an item's text at a column**: a wrapped continuation line splits the item, its tail rendering as stray paragraph text between the list blocks (a shipped doc's eight-item list parsed as two items plus paragraph fragments until every item was unwrapped). For description lists, the term (`;`) and definition (`:`) are part of the same list block — no newlines between pairs.
- **Whitespace management**: `\whitespace trim` as the first pragma in UI and widget tiddlers; **DO NOT** include it in stylesheets or dictionary tiddlers.
- **Backticks** are for inline code in documentation, including field names, variables and literal paths. Do not use them for string construction or interpolation in wikitext; use double quotes or variable/filter lookups.
- **Shortcut conditionals**: `<%if ... %>` and `<%endif%>`, never `<$endif%>`.
- **Explicit ends**: every `\procedure`/`\widget` ends with an explicit `\end` — a single `\` breaks global registration.
- **Indentation in code blocks is 2 spaces**: one nesting level = +2; attribute continuation lines sit at their governing tag's indent + 2 (never aligned to the first attribute). Only already-indented code — never create indents or linebreaks for style, and never re-indent triple-quoted content where whitespace is literal output. Comment interiors keep their prose alignment.
- **Filename matching**: filenames for `.tid` files match their `title:` field exactly. Standard tiddlers use the title (`My Tiddler.tid`); system/override tiddlers in a wiki's `tiddlers/` folder replace `/` and `:` with `_` (`$__plugins_Foo_ui_bar.tid`); plugin source files' relative path matches the title suffix (`plugins/Foo/ui/bar.tid`). Move the source with a renamed plugin title, following the owning tree’s convention for config and registration paths. Check tests and scripts that read files by path as well as links by title.
- **Site folders are not title prefixes.** Under `editions/site/tiddlers/`, keep `Vocabulary.tid` and `Naming principles.tid` in `vocabulary/` and individual definitions in `vocabulary/terms/`. Release notes and migration guides belong in `versions/`; `Version history.tid` stays at the site tiddler root. Use plain titles such as `Project` and `Migrating from HyperGSD 0.15.0`. See [Vocabulary and API pages](../hypergsd-maintenance/references/naming-and-upgrades.md#vocabulary-and-api-pages).
- **Header separation**: exactly one blank line between the tiddler headers (title, tags) and the first pragma.
- **Pragma blocks**: all pragmas (`\whitespace trim`, `\procedure`, `\widget`) on consecutive lines — NEVER a blank line within the block (it terminates global registration).
- **Trailing newlines**: files without a final newline are stripped deliberately — never restore, flag or "clean up" one.

# Stylesheets

- Prefer 2025-baseline features: nesting, custom properties for per-class colour variants, logical properties (`padding-inline`/`padding-block`/`margin-inline`/`margin-block`), `clip-path: inset(50%)` for visually-hidden rules, `:empty` for collapsing containers.
- Keep class names in the plugin's namespaces: `hgsd-*` for plugin chrome, `gsd-*` for GSD5-inherited surface.
- Plugin styles are public API for user content — audit with usage greps across both the plugin and user tiddlers before removing any rule.

# Engine knowledge lives elsewhere

Filter semantics, pragma punctuation traps, widget/refresh behaviour, fakeDOM quirks, persistence rules and version notes are in the **TiddlyWiki-mechanics** skill — load it when writing or debugging wikitext.