import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { createVisionAssistant, type VisionAssistant, type VisionProvider } from "../tools/vision-ai";

export type Settings = {
  provider: VisionProvider,
  anthropicApiKey: string,
  googleApiKey: string,
  /** Optional model override; blank means the provider default. */
  model: string,
}

const DEFAULT_SETTINGS: Settings = {
  provider: "anthropic",
  anthropicApiKey: "",
  googleApiKey: "",
  model: "",
};

const STORAGE_KEY = "form-filler-settings";

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

type SettingsContextValue = {
  settings: Settings,
  updateSettings: (patch: Partial<Settings>) => void,
  /** Null when the selected provider has no API key configured. */
  assistant: VisionAssistant | null,
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);

  const updateSettings = (patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const assistant = useMemo(() => {
    const apiKey = settings.provider === "anthropic"
      ? settings.anthropicApiKey
      : settings.googleApiKey;
    if (!apiKey) return null;
    return createVisionAssistant({
      provider: settings.provider,
      apiKey,
      model: settings.model || undefined,
    });
  }, [settings.provider, settings.anthropicApiKey, settings.googleApiKey, settings.model]);

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, assistant }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (!value) throw new Error("useSettings must be used inside SettingsProvider");
  return value;
}
