"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type Kept = { kept: ReadonlySet<number>; keep: (issueId: number) => void };

const KeptContext = createContext<Kept | null>(null);

/**
 * Issues marked on this visit stay in a filtered list, even once they no longer match,
 * until the page is reloaded, left or filtered again.
 */
export function KeptIssues({ children }: { children: ReactNode }) {
  const [kept, setKept] = useState<ReadonlySet<number>>(() => new Set());
  const keep = useCallback((issueId: number) => setKept((current) => (current.has(issueId) ? current : new Set(current).add(issueId))), []);
  const value = useMemo(() => ({ kept, keep }), [kept, keep]);
  return <KeptContext.Provider value={value}>{children}</KeptContext.Provider>;
}

export function useKeepIssue() {
  return useContext(KeptContext)?.keep;
}

type ShownProps = {
  /** Every issue inside. */
  issueIds: readonly number[];
  /** The ones that match the filter now. */
  matching: readonly number[];
  children: ReactNode;
};

function useAnyShown(issueIds: readonly number[], matching: readonly number[]) {
  const kept = useContext(KeptContext)?.kept;
  return matching.length > 0 || (kept !== undefined && issueIds.some((id) => kept.has(id)));
}

export function Shown({ issueIds, matching, children }: ShownProps) {
  return useAnyShown(issueIds, matching) ? children : null;
}

export function NoneShown({ issueIds, matching, children }: ShownProps) {
  return useAnyShown(issueIds, matching) ? null : children;
}
