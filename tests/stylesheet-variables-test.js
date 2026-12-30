const { boot, textOf, t, finish } = require("./lib/harness");

const { wiki, $tw, doc } = boot();
const parser = wiki.parseTiddler("$:/core/ui/PageStylesheet");
function renderStylesheet(palette, layout) {
  wiki.addTiddler({ title: "$:/palette", text: "$:/palettes/" + palette });
  wiki.addTiddler({ title: "$:/config/hypergsd/section-layout", text: layout });
  const style = doc.createElement("style");
  wiki.makeWidget(parser, { document: doc, parentWidget: $tw.rootWidget }).render(style);
  return textOf(style);
}

wiki.addTiddler({ title: "$:/themes/tiddlywiki/vanilla/metrics/sidebarbreakpoint", text: "960px" });
const vanilla = renderStylesheet("Vanilla", "vertical");
const twilight = renderStylesheet("Twilight", "horizontal");
const mutedRule = ".gsd-muted { color: var(--tpc-muted-foreground); fill: var(--tpc-muted-foreground); }";
const paletteValue = css => css.match(/--tpc-muted-foreground: ([^;]+);/)?.[1];
t("muted controls use the same native CSS references across palettes", [vanilla, twilight].every(css => css.includes(mutedRule)), true);
t("core supplies a different muted foreground for each palette", Boolean(paletteValue(vanilla) && paletteValue(twilight) && paletteValue(vanilla) !== paletteValue(twilight)), true);
t("mixed stylesheet references survive Wikitext rendering", /button\.item-status \{[^}]*border: 1px solid var\(--tpc-sidebar-controls-foreground\);/.test(vanilla) && /\.hgsd-priority-option \{[^}]*border: 1px solid var\(--tpc-tiddler-info-border\);/.test(vanilla) && /\.hgsd-panel-fieldset \{[^}]*border: 1px solid var\(--tpc-tiddler-info-border\);/.test(vanilla), true);
t("status pills still get their generated custom properties", /\.action-next\s*\{\s*--pill-bg:[^;]+;\s*--pill-fg:[^;]+;/.test(vanilla), true);
t("panel layout still uses the wiki setting", vanilla.includes(".hgsd-capture > div { display: flex;") && twilight.includes(".hgsd-capture > div { display: contents;"), true);
t("the media query still uses the configured breakpoint", /@media \(max-width: 960px\) \{[^}]*\.gsd-panel, \.hgsd-capture \{ flex-direction: column;/.test(vanilla), true);
finish("STYLESHEET VARIABLES");
