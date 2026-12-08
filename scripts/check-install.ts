import { appendFileSync, readFileSync } from "node:fs";

export type InstallWarning = { kind: "deprecated" | "install-script"; name: string; version: string; detail: string };
export type AllowedWarning = { kind: InstallWarning["kind"]; package: string; reason: string; issue: string };

export const allowedWarningsFile = "install-warnings.json";

const deprecated = /^npm warn deprecated ((?:@[^/\s]+\/)?[^@\s]+)@(\S+): (.*)$/;
const installScript = /^npm warn install-scripts\s+((?:@[^/\s]+\/)?[^@\s]+)@(\S+) \((.*)\)$/;

export function parseInstallWarnings(output: string): InstallWarning[] {
  const found = new Map<string, InstallWarning>();
  for (const line of output.split(/\r?\n/)) {
    const d = deprecated.exec(line);
    const s = d ? null : installScript.exec(line);
    const match = d ?? s;
    if (!match) continue;
    const warning: InstallWarning = { kind: d ? "deprecated" : "install-script", name: match[1], version: match[2], detail: match[3] };
    found.set(`${warning.kind} ${warning.name}@${warning.version}`, warning);
  }
  return [...found.values()];
}

export function checkInstall(warnings: InstallWarning[], allowed: AllowedWarning[]) {
  const reasonFor = (w: InstallWarning) => allowed.find((a) => a.kind === w.kind && a.package === w.name);
  return {
    failing: warnings.filter((w) => !reasonFor(w)),
    allowed: warnings.flatMap((w) => {
      const a = reasonFor(w);
      return a ? [{ ...w, reason: a.reason, issue: a.issue }] : [];
    })
  };
}

export function installSummary({ failing, allowed }: ReturnType<typeof checkInstall>) {
  const row = (w: InstallWarning, note: string) =>
    `| ${w.kind === "deprecated" ? "Deprecated" : "Install script"} | \`${w.name}@${w.version}\` | ${w.detail.replaceAll("|", "\\|")} | ${note} |`;
  const lines = ["### Install", ""];
  if (failing.length === 0 && allowed.length === 0) {
    lines.push("`npm ci` printed no deprecation or install-script warnings.");
  } else {
    lines.push(
      failing.length === 0
        ? "`npm ci` printed only allowed warnings."
        : `\`npm ci\` printed ${failing.length} warning${failing.length === 1 ? "" : "s"} that must be fixed, or added to \`${allowedWarningsFile}\` with a reason and an issue.`,
      "",
      "| Warning | Package | Detail | Status |",
      "| --- | --- | --- | --- |",
      ...failing.map((w) => row(w, "**Fails**")),
      ...allowed.map((w) => row(w, `Allowed: ${w.reason} (${w.issue})`))
    );
  }
  return `${lines.join("\n")}\n`;
}

if (process.argv[1]?.endsWith("check-install.ts")) {
  const logFile = process.argv[2];
  if (!logFile) {
    console.error("Usage: node --import tsx scripts/check-install.ts <npm ci output file>");
    process.exit(2);
  }
  const { allowedWarnings } = JSON.parse(readFileSync(allowedWarningsFile, "utf8")) as { allowedWarnings: AllowedWarning[] };
  const result = checkInstall(parseInstallWarnings(readFileSync(logFile, "utf8")), allowedWarnings);
  const summary = installSummary(result);
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  for (const w of result.failing) {
    console.log(`::error::npm ci warns: ${w.kind === "deprecated" ? "deprecated" : "install script in"} ${w.name}@${w.version}: ${w.detail}`);
  }
  if (result.failing.length > 0) process.exit(1);
}
