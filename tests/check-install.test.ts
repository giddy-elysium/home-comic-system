import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { allowedWarningsFile, checkInstall, installSummary, parseInstallWarnings, type AllowedWarning } from "../scripts/check-install";

const output = `
added 812 packages in 21s
npm warn deprecated @esbuild-kit/esm-loader@2.6.5: Merged into tsx: https://tsx.hirok.io
npm warn deprecated prebuild-install@7.1.3: No longer maintained.
npm warn install-scripts 3 packages have install scripts not yet covered by allowScripts:
npm warn install-scripts   vue-demi@0.14.10 (postinstall: node -e "try{require('./scripts/postinstall.js')}catch(e){}")
npm warn install-scripts   vue-demi@0.14.10 (postinstall: node -e "try{require('./scripts/postinstall.js')}catch(e){}")
npm warn install-scripts
npm warn install-scripts Run \`npm install-scripts ls\` to review, or \`npm install-scripts approve <pkg>\` to allow.
npm warn ERESOLVE overriding peer dependency
`;

const vueDemi: AllowedWarning = {
  kind: "install-script",
  package: "vue-demi",
  reason: "Only picks between Vue 2 and 3",
  issue: "#93"
};

test("finds each deprecated package and each uncovered install script once", () => {
  assert.deepEqual(
    parseInstallWarnings(output).map((w) => `${w.kind} ${w.name}@${w.version}`),
    ["deprecated @esbuild-kit/esm-loader@2.6.5", "deprecated prebuild-install@7.1.3", "install-script vue-demi@0.14.10"]
  );
});

test("a clean install passes and says so", () => {
  const result = checkInstall(parseInstallWarnings("added 812 packages in 21s\n"), []);

  assert.deepEqual(result, { failing: [], allowed: [] });
  assert.match(installSummary(result), /no deprecation or install-script warnings/);
});

test("a new deprecated package fails and the summary names it", () => {
  const result = checkInstall(parseInstallWarnings(output), [vueDemi]);

  assert.deepEqual(
    result.failing.map((w) => w.name),
    ["@esbuild-kit/esm-loader", "prebuild-install"]
  );
  const summary = installSummary(result);
  assert.match(summary, /2 warnings that must be fixed/);
  assert.match(summary, /`@esbuild-kit\/esm-loader@2\.6\.5` \| Merged into tsx: https:\/\/tsx\.hirok\.io \| \*\*Fails\*\*/);
});

test("an allowed warning passes and the summary gives its reason and issue", () => {
  const result = checkInstall(
    parseInstallWarnings(output).filter((w) => w.name === "vue-demi"),
    [vueDemi]
  );

  assert.deepEqual(result.failing, []);
  assert.match(installSummary(result), /only allowed warnings[\s\S]*`vue-demi@0\.14\.10`.*Allowed: Only picks between Vue 2 and 3 \(#93\)/);
});

test("an allowed entry covers only its own kind of warning", () => {
  const result = checkInstall(parseInstallWarnings(output), [{ ...vueDemi, package: "prebuild-install" }]);

  assert.ok(result.failing.some((w) => w.name === "prebuild-install"));
});

test("every allowed warning has a reason and an issue", () => {
  const { allowedWarnings } = JSON.parse(readFileSync(allowedWarningsFile, "utf8")) as { allowedWarnings: AllowedWarning[] };

  for (const a of allowedWarnings) {
    assert.ok(["deprecated", "install-script"].includes(a.kind), `${a.package}: kind`);
    assert.ok(a.reason.trim(), `${a.package}: reason`);
    assert.match(a.issue, /^#\d+$/, `${a.package}: issue`);
  }
});
