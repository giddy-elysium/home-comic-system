"use client";

import { useEffect } from "react";

import { importBrowserMarks } from "@/app/actions";

const legacyStorageKey = "back-issue-radar-collection-v1";

export function LegacyImport() {
  useEffect(() => {
    const saved = window.localStorage.getItem(legacyStorageKey);
    if (saved) {
      importBrowserMarks(saved).then(() => window.localStorage.removeItem(legacyStorageKey));
    }
  }, []);

  return null;
}
