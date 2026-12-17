"use client";

import { useEffect, useRef, useCallback } from "react";

export interface Draft<T> {
  data: T;
  savedAt: number; // ms since epoch
  baseline?: T;    // server-known state at the time of editing — used to detect stale drafts
}

interface Options<T> {
  // Skip writes when the value matches initial (avoids restoring an
  // "unchanged" draft if the user opened the form and did nothing).
  isPristine?: () => boolean;
  // Snapshot of the server-known state at the time of editing.
  // Stored alongside data so the consumer can detect stale drafts
  // (e.g. when the article was edited on another device).
  baseline?: T;
  // Debounce delay; default 2s.
  debounceMs?: number;
}

// Autosaves `value` to localStorage under `key` after `debounceMs` of inactivity.
// Returns helpers to load/clear the saved draft and to push/pop an "undo restore"
// snapshot stored in sessionStorage (tab-scoped, evaporates on tab close).
//
// SSR-safe: all storage access happens inside effects/callbacks, never at render.
export function useAutosaveDraft<T>(
  key: string,
  value: T,
  options: Options<T> = {},
) {
  const { isPristine, baseline, debounceMs = 2000 } = options;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Latest baseline kept in a ref so the write effect doesn't re-run when it changes
  // (we just want the most recent value when the timer fires).
  const baselineRef = useRef(baseline);
  baselineRef.current = baseline;

  useEffect(() => {
    if (isPristine?.()) return;

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      try {
        const payload: Draft<T> = {
          data: value,
          savedAt: Date.now(),
          baseline: baselineRef.current,
        };
        localStorage.setItem(key, JSON.stringify(payload));
      } catch {
        // Quota exceeded or storage disabled — silently skip.
      }
    }, debounceMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [key, value, debounceMs, isPristine]);

  const loadDraft = useCallback((): Draft<T> | null => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw) as Draft<T>;
    } catch {
      return null;
    }
  }, [key]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }, [key]);

  // Pre-restore snapshot: stored in sessionStorage so it auto-clears on tab close
  // and is scoped to this single editing session. Used to support "Undo restore".
  const undoKey = `${key}:undo`;

  const pushUndoSnapshot = useCallback(
    (snapshot: T) => {
      try {
        sessionStorage.setItem(undoKey, JSON.stringify(snapshot));
      } catch {
        // ignore
      }
    },
    [undoKey],
  );

  const popUndoSnapshot = useCallback((): T | null => {
    try {
      const raw = sessionStorage.getItem(undoKey);
      if (!raw) return null;
      sessionStorage.removeItem(undoKey);
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }, [undoKey]);

  const clearUndoSnapshot = useCallback(() => {
    try {
      sessionStorage.removeItem(undoKey);
    } catch {
      // ignore
    }
  }, [undoKey]);

  return {
    loadDraft,
    clearDraft,
    pushUndoSnapshot,
    popUndoSnapshot,
    clearUndoSnapshot,
  };
}
