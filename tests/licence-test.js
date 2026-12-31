"use strict";

const { boot, t, finish } = require("./lib/harness");

const { wiki } = boot("fixture-absent");
const licenceTitle = "$:/plugins/yan/hypergsd/licence-apache-2.0";

t("The plugin licence notice links to the bundled text", wiki.getTiddlerLinks("$:/plugins/yan/hypergsd/licence").includes(licenceTitle), true);

finish("LICENCE");
