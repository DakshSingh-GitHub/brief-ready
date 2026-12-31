import React from "react";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  SettingsProvider,
  useSettings,
} from "@/lib/settings";

function Probe() {
  const { settings, resolvedTheme, updateSetting, resetSettings } = useSettings();
  return React.createElement(
    "div",
    null,
    React.createElement("span", { "data-testid": "theme" }, resolvedTheme),
    React.createElement("span", { "data-testid": "tone" }, settings.default_tone),
    React.createElement("span", { "data-testid": "pii" }, String(settings.auto_mask_pii)),
    React.createElement("span", { "data-testid": "eph" }, String(settings.default_ephemeral)),
    React.createElement("button", { onClick: () => updateSetting("theme", "dark") }, "set-dark"),
    React.createElement(
      "button",
      { onClick: () => updateSetting("default_tone", "formal") },
      "set-formal"
    ),
    React.createElement("button", { onClick: () => updateSetting("auto_mask_pii", true) }, "set-pii"),
    React.createElement(
      "button",
      { onClick: () => updateSetting("default_ephemeral", true) },
      "set-eph"
    ),
    React.createElement("button", { onClick: () => resetSettings() }, "reset")
  );
}

describe("SettingsProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("persists theme, tone, auto_mask_pii, default_ephemeral and syncs data-theme", () => {
    render(React.createElement(SettingsProvider, null, React.createElement(Probe)));

    expect(screen.getByTestId("theme").textContent).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");

    act(() => {
      screen.getByText("set-dark").click();
      screen.getByText("set-formal").click();
      screen.getByText("set-pii").click();
      screen.getByText("set-eph").click();
    });

    expect(screen.getByTestId("theme").textContent).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(screen.getByTestId("tone").textContent).toBe("formal");
    expect(screen.getByTestId("pii").textContent).toBe("true");
    expect(screen.getByTestId("eph").textContent).toBe("true");

    const stored = JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY) || "{}");
    expect(stored).toEqual({
      theme: "dark",
      default_tone: "formal",
      auto_mask_pii: true,
      default_ephemeral: true,
    });

    act(() => {
      screen.getByText("reset").click();
    });
    expect(JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY) || "{}")).toEqual(
      DEFAULT_SETTINGS
    );
  });
});
