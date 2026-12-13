"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {execFileSync, spawnSync} = require("node:child_process");
const {t, finish} = require("./lib/harness");
const root = path.resolve(__dirname, "..");
const directory = fs.mkdtempSync(path.join(os.tmpdir(), "hypergsd-test-"));
// Git hooks can export the caller's index and repository into child processes.
const environment = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));
const options = {cwd: directory, encoding: "utf8", env: environment};
const git = (...argumentsList) => execFileSync("git", argumentsList, options).trim();
const script = path.join(root, "scripts/edition.js");
const build = (...argumentsList) => spawnSync(process.execPath, [script, "build", "all", ...argumentsList], options);

try {
  git("init", "-q");
  const files = execFileSync("git", ["ls-files", "-z", "plugins", "editions"], {cwd: root, encoding: "utf8"});
  for (const name of files.split("\0").filter(Boolean)) {
    const destination = path.join(directory, name);
    fs.mkdirSync(path.dirname(destination), {recursive: true});
    fs.copyFileSync(path.join(root, name), destination);
  }
  function snapshot() {
    git("add", "plugins", "editions");
    git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "Fixture");
  }
  snapshot();
  git("tag", "v9.0.1-dev");
  git("tag", "v9.0.0-rc1");
  t("no release means no build", build("release").stderr.includes("No release tag"), true);
  git("tag", "v1.9.0");
  git("tag", "v1.10.0");
  git("tag", "v1.10.2");
  git("tag", "v1.10.10");
  const marker = "UnreleasedFixtureMember";
  fs.writeFileSync(path.join(directory, "plugins/hypergsd/fixture.tid"), "title: $:/plugins/yan/hypergsd/" + marker + "\n\nFixture");
  const extra = path.join(directory, "plugins/hypergsd-fixture");
  fs.mkdirSync(extra);
  fs.writeFileSync(path.join(extra, "plugin.info"), JSON.stringify({title: "$:/plugins/yan/hypergsd-fixture", version: "1.0.1", "plugin-type": "plugin"}));
  snapshot();
  const historical = build("release", "--tag", "v1.9.0");
  t("historical tag overrides selection", historical.status === 0 && historical.stdout.includes("v1.9.0"), true);
  t("historical build excludes later member", fs.readFileSync(path.join(directory, "output/release/index.html"), "utf8").includes(marker), false);
  const development = build("dev");
  const release = build("release");
  for (const result of [development, release]) {
    if (result.status !== 0) throw new Error(result.stderr);
  }
  t("highest numeric point release", release.stdout.includes("v1.10.10"), true);
  for (const source of ["dev", "release"]) {
    const output = path.join(directory, "output", source);
    const site = fs.readFileSync(path.join(output, "index.html"), "utf8");
    const folder = path.join(output, "library/recipes/library/tiddlers");
    const library = fs.readdirSync(folder).map(name => fs.readFileSync(path.join(folder, name), "utf8")).join("\n");
    for (const [name, content] of Object.entries({site, library})) {
      t(source + " " + name + " includes main plugin", content.includes("$:/plugins/yan/hypergsd"), true);
      t(source + " " + name + " modified plugin", content.includes(marker), source === "dev");
      t(source + " " + name + " new plugin", content.includes("$:/plugins/yan/hypergsd-fixture"), source === "dev");
    }
  }
  t("no staging", fs.existsSync(path.join(directory, "editions/site/plugins")), false);
  t("reject development tag", build("release", "--tag", "v9.0.1-dev").status !== 0, true);
} finally {
  fs.rmSync(directory, {recursive: true, force: true});
}
finish("Edition builds");
