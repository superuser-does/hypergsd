"use strict";

const { createHash } = require("crypto");
const { boot, t, finish } = require("./lib/harness");

const { wiki } = boot("fixture-absent");
const licenceTitle = "$:/plugins/yan/hypergsd/licence-apache-2.0";
const licence = wiki.getTiddler(licenceTitle);
const apacheLicenceChecksum = "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30";
const bundledChecksum = licence && createHash("sha256").update(licence.fields.text.replace(/\n?$/, "\n")).digest("hex");

t("The main plugin ships the Apache licence as plain text", licence ? licence.fields.type : null, "text/plain");
t("The bundled text matches the ASF licence apart from the final newline", bundledChecksum, apacheLicenceChecksum);
t("The plugin licence notice links to the bundled text", wiki.getTiddlerLinks("$:/plugins/yan/hypergsd/licence").includes(licenceTitle), true);

finish("LICENCE");
