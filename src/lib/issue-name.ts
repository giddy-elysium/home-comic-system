/** `#4` for a numbered issue, `Annual #1` or `Vol. 1 TP` for the rest. */
export function issueName(issue: { kind: string; label: string }) {
  if (issue.kind === "main" || /^(\d|½)/.test(issue.label)) return `#${issue.label}`;
  return issue.label.replace(/\s(\d[\d.]*|½)$/, " #$1");
}
