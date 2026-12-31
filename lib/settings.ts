"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { AppSettings } from "@/lib/types";

export const SETTINGS_STORAGE_KEY = "briefready_settings_v1";

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "light",
  default_tone: "friendly",
  auto_mask_pii: false,
  default_ephemeral: false,
};

interface SettingsContextValue {
  settings: AppSettings;
  resolvedTheme: "light" | "dark";
  updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedParsed: AppSettings = DEFAULT_SETTINGS;

function notifySettingsListeners() {
  for (const listener of listeners) listener();
}

function subscribeSettings(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SETTINGS_STORAGE_KEY) listener();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getSettingsSnapshot(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
  if (raw === cachedRaw) return cachedParsed;
  cachedRaw = raw;
  if (!raw) {
    cachedParsed = DEFAULT_SETTINGS;
    return cachedParsed;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    cachedParsed = {
      theme:
        parsed.theme === "dark" || parsed.theme === "light" || parsed.theme === "system"
          ? parsed.theme
          : DEFAULT_SETTINGS.theme,
      default_tone:
        parsed.default_tone === "friendly" ||
        parsed.default_tone === "concise" ||
        parsed.default_tone === "formal"
          ? parsed.default_tone
          : DEFAULT_SETTINGS.default_tone,
      auto_mask_pii:
        typeof parsed.auto_mask_pii === "boolean"
          ? parsed.auto_mask_pii
          : DEFAULT_SETTINGS.auto_mask_pii,
      default_ephemeral:
        typeof parsed.default_ephemeral === "boolean"
          ? parsed.default_ephemeral
          : DEFAULT_SETTINGS.default_ephemeral,
    };
  } catch {
    cachedParsed = DEFAULT_SETTINGS;
  }
  return cachedParsed;
}

function getServerSettingsSnapshot(): AppSettings {
  return DEFAULT_SETTINGS;
}

function resolveTheme(theme: AppSettings["theme"]): "light" | "dark" {
  if (theme === "dark" || theme === "light") return theme;
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

function writeStoredSettings(next: AppSettings) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedParsed = next;
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, serialized);
  notifySettingsListeners();
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const settings = useSyncExternalStore(
    subscribeSettings,
    getSettingsSnapshot,
    getServerSettingsSnapshot
  );

  const resolvedTheme = useMemo(() => resolveTheme(settings.theme), [settings.theme]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  useEffect(() => {
    if (settings.theme !== "system" || typeof window === "undefined" || !window.matchMedia) {
      return;
    }
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      document.documentElement.dataset.theme = media.matches ? "dark" : "light";
    };
    media.addEventListener?.("change", listener);
    return () => media.removeEventListener?.("change", listener);
  }, [settings.theme]);

  const updateSetting = useCallback(
    <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      const current = getSettingsSnapshot();
      writeStoredSettings({ ...current, [key]: value });
    },
    []
  );

  const resetSettings = useCallback(() => {
    writeStoredSettings(DEFAULT_SETTINGS);
  }, []);

  const value = useMemo(
    () => ({ settings, resolvedTheme, updateSetting, resetSettings }),
    [settings, resolvedTheme, updateSetting, resetSettings]
  );

  return React.createElement(SettingsContext.Provider, { value }, children);
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used within a SettingsProvider.");
  }
  return ctx;
}
