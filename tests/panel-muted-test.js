"use strict";

const { boot, makeRender, textOf, t, finish } = require("./lib/harness");
const { wiki, doc, $tw } = boot();
const render = makeRender(wiki, doc, $tw);
const stylesheet = textOf(render("$:/plugins/yan/hypergsd/ui/stylesheet/sections").c);

// Browser checks cover computed opacity; this guards the stylesheet's wikitext transport.
t("completed panels carry a constant fade and half greyscale",
  /&:has\(input\[data-hgsd-action="complete"\]:checked\)\s*\{\s*opacity:\s*0\.76;\s*filter:\s*grayscale\(0\.5\);\s*\}/.test(stylesheet), true);

finish("PANEL MUTED");
