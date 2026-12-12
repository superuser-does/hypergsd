"use strict";

const { boot, makeRender, textOf, t, finish } = require("./lib/harness");
const { wiki, doc, $tw } = boot();
const render = makeRender(wiki, doc, $tw);
const stylesheet = textOf(render("$:/plugins/yan/hypergsd/ui/stylesheet/sections").c);

// Browser checks cover computed opacity; this guards the stylesheet's wikitext transport.
t("the panel's own completion attribute applies the fade and greyscale",
  /&\[data-hgsd-complete="true"\]\s*\{\s*opacity:\s*0\.7;\s*filter:\s*grayscale\(0\.3\);\s*\}/.test(stylesheet), true);

finish("PANEL MUTED");
