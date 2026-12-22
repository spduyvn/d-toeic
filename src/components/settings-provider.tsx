"use client";

import { createContext, useCallback, useContext, useEffect, type ReactNode } from "react";
import { getDb } from "@/db/schema";
import { loadSettings, saveSettings } from "@/db/repo";
import { useLive } from "@/hooks/use-live";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";
import { applyTheme } from "@/lib/theme";

interface Ctx {
  settings: Settings;
  loaded: boolean;
  update: (patch: Partial<Settings>) => Promise<void>;
}

const SettingsContext = createContext<Ctx>({ settings: DEFAULT_SETTINGS, loaded: false, update: async () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const live = useLive(() => loadSettings(getDb()));
  const settings = live ?? DEFAULT_SETTINGS;

  useEffect(() => {
    if (!live) return;
    applyTheme(live);
    if (live.theme !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme(live);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [live]);

  const update = useCallback(async (patch: Partial<Settings>) => {
    await saveSettings(getDb(), patch);
  }, []);

  return <SettingsContext.Provider value={{ settings, loaded: !!live, update }}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  return useContext(SettingsContext);
}
