"use strict";

const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const {execFileSync, spawn} = require("node:child_process");
const {once} = require("node:events");
const {parseArgs} = require("node:util");
const {positionals, values} = parseArgs({allowPositionals: true, options: {tag: {type: "string"}}});
const [operation, edition, source] = positionals;
const serving = operation === "serve";
const release = source === "release";
const output = path.resolve("output", source || "");
const library = path.join(output, "library");
const tiddlywiki = require.resolve("tiddlywiki/tiddlywiki.js");

function git(...parameters) {
  return execFileSync("git", parameters, {encoding: "utf8"}).trim();
}

function extract(directory, revision, ...paths) {
  const archive = path.join(directory, "snapshot.tar");
  git("archive", "--format=tar", "--output=" + archive, revision, "--", ...paths);
  execFileSync("tar", ["-xf", archive, "-C", directory]);
}

function selectRelease(directory) {
  const tags = git("tag", "--merged", "HEAD", "--sort=-version:refname").split("\n")
    .filter(tag => /^v[0-9]+\.[0-9]+\.[0-9]+$/.test(tag));
  const tag = values.tag ?? tags[0];
  if (!tags.includes(tag)) throw new Error("No release tag reachable from HEAD matching " + (tag ?? "vX.Y.Z"));
  const commit = git("rev-parse", "refs/tags/" + tag + "^{commit}");
  console.log("Plugin release:", tag, commit);
  extract(directory, commit, "plugins");
  if (serving && edition === "site") return;
  extract(directory, "HEAD", "editions/site/tiddlers", "editions/plugin-library/thirdparty");
  fs.copyFileSync("editions/site/tiddlywiki.info", path.join(directory, "editions/site/tiddlywiki.info"));
}

function buildLibrary(directory, root, plugins) {
  const searchPath = path.join(directory, "library-plugins");
  fs.mkdirSync(searchPath);
  // The library scanner expects a publisher directory above the plugin folders.
  fs.symlinkSync(plugins, path.join(searchPath, "yan"), "junction");
  execFileSync(process.execPath, [path.join(__dirname, "stage-plugin-json.js"),
    path.join(root, "editions/site/tiddlers/$__plugins_flibbles_relink.json"),
    path.join(root, "editions/site/tiddlers/$__plugins_kookma_trashbin.json"),
    path.join(root, "editions/plugin-library/thirdparty/$__plugins_euth_drawers.json"),
    "--out", searchPath], {stdio: "inherit"});
  fs.rmSync(library, {recursive: true, force: true});
  execFileSync(process.execPath, [tiddlywiki, "editions/plugin-library", "--output", library, "--build", "library"], {
    stdio: "inherit", env: {...process.env, TIDDLYWIKI_PLUGIN_PATH: searchPath}
  });
}

function serveLibrary() {
  // TiddlyWiki stores URL-encoded filenames and requests them encoded a second time.
  const files = new Map();
  for (const name of fs.readdirSync(library, {recursive: true})) {
    if (!/\.(html|json)$/.test(name)) continue;
    const url = "/library/" + name.split(path.sep).join("/");
    const content = fs.readFileSync(path.join(library, name));
    files.set(url, content);
    files.set(encodeURI(url), content);
  }
  http.createServer((request, response) => {
    const url = request.url.split("?")[0];
    const content = files.get(url);
    if (!content) return response.writeHead(404).end();
    response.writeHead(200, {"Content-Type": url.endsWith(".json") ? "application/json" : "text/html; charset=utf-8"});
    response.end(content);
  }).listen(8081, "127.0.0.1", () => console.log("http://localhost:8081/library/pluginlibrary.html"));
}

async function serveSite(references, site) {
  const server = spawn(process.execPath, [tiddlywiki, ...references, site, "--listen", "host=127.0.0.1", "port=8080"], {stdio: "inherit"});
  // npm can forward the terminal signal a second time before the syncer exits.
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));
  const [status, signal] = await once(server, "exit");
  if (status !== 0 && signal !== "SIGINT" && signal !== "SIGTERM") throw new Error("Site server stopped: " + (signal || status));
}

async function run(directory) {
  if (positionals.length !== 3 || !["build", "serve"].includes(operation) ||
      !["site", "library", "all"].includes(edition) || (serving && edition === "all") ||
      !["dev", "release"].includes(source) || (!release && values.tag !== undefined)) {
    throw new Error("Expected build|serve site|library|all dev|release [--tag vX.Y.Z (release only)]");
  }
  if (release) selectRelease(directory);
  const root = release ? directory : process.cwd();
  const plugins = path.join(root, "plugins");
  const names = fs.readdirSync(plugins).filter(name => /^hypergsd(?:-|$)/.test(name));
  if (!names.includes("hypergsd")) throw new Error("Missing HyperGSD plugin");
  const references = names.map(name => {
    const folder = path.join(plugins, name);
    const manifest = JSON.parse(fs.readFileSync(path.join(folder, "plugin.info"), "utf8"));
    console.log(name, manifest.version);
    return "++" + folder;
  });
  if (edition !== "library") {
    let site = path.resolve("editions/site");
    if (serving) {
      if (fs.existsSync(path.join(site, "plugins"))) throw new Error("Move the obsolete editions/site/plugins directory aside before serving");
      return serveSite(references, site);
    }
    if (release) {
      site = path.join(directory, "editions/site");
    } else {
      // The filesystem syncer can save state even during a single-file render.
      const copy = path.join(directory, "site");
      fs.cpSync(site, copy, {recursive: true, filter: entry => entry !== path.join(site, "plugins")});
      site = copy;
    }
    // An untitled .gitkeep otherwise ships with the absolute temporary path as its title.
    fs.rmSync(path.join(site, "tiddlers/.gitkeep"), {force: true});
    execFileSync(process.execPath, [tiddlywiki, ...references, site, "--output", output, "--build", "single-file"], {stdio: "inherit"});
  }
  if (edition !== "site") {
    buildLibrary(directory, root, plugins);
    if (serving) serveLibrary();
  }
}

const directory = fs.mkdtempSync(path.join(os.tmpdir(), "hypergsd-"));
run(directory).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => {
  fs.rmSync(directory, {recursive: true, force: true});
});
