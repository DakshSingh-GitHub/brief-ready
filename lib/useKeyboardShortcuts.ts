"use client";

import { useEffect } from "react";

interface ShortcutOptions {
  enabled: boolean;
  onEscape?: () => void;
  onPrevHighlight?: () => void;
  onNextHighlight?: () => void;
  onSwitchTab?: (tab: "audit" | "brief" | "questions") => void;
}

export function useKeyboardShortcuts({
  enabled,
  onEscape,
  onPrevHighlight,
  onNextHighlight,
  onSwitchTab,
}: ShortcutOptions) {
  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        onEscape?.();
        return;
      }

      if (isEditing || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "[") {
        e.preventDefault();
        onPrevHighlight?.();
      } else if (e.key === "]") {
        e.preventDefault();
        onNextHighlight?.();
      } else if (e.key === "1") {
        onSwitchTab?.("audit");
      } else if (e.key === "2") {
        onSwitchTab?.("brief");
      } else if (e.key === "3") {
        onSwitchTab?.("questions");
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, onEscape, onPrevHighlight, onNextHighlight, onSwitchTab]);
}
