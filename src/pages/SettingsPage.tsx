import { Link } from "react-router-dom";
import { useSettings } from "../data/settings";
import type { VisionProvider } from "../tools/vision-ai";

export function SettingsPage() {
  const { settings, updateSettings } = useSettings();

  return (
    <main className="page narrow">
      <header className="page-header">
        <h1>Settings</h1>
        <Link to="/">← Back</Link>
      </header>

      <label className="field">
        <span>Vision provider</span>
        <select
          value={settings.provider}
          onChange={(event) => updateSettings({ provider: event.target.value as VisionProvider })}
        >
          <option value="anthropic">Claude (Anthropic)</option>
          <option value="google">Gemini (Google)</option>
        </select>
      </label>

      <label className="field">
        <span>Anthropic API key</span>
        <input
          type="password"
          value={settings.anthropicApiKey}
          onChange={(event) => updateSettings({ anthropicApiKey: event.target.value })}
          placeholder="sk-ant-…"
        />
      </label>

      <label className="field">
        <span>Google API key</span>
        <input
          type="password"
          value={settings.googleApiKey}
          onChange={(event) => updateSettings({ googleApiKey: event.target.value })}
          placeholder="AIza…"
        />
      </label>

      <label className="field">
        <span>Model override (optional)</span>
        <input
          type="text"
          value={settings.model}
          onChange={(event) => updateSettings({ model: event.target.value })}
          placeholder="blank = provider default (claude-opus-4-8 / gemini-2.5-pro)"
        />
      </label>

      <p className="hint">
        Keys are stored only in this browser's localStorage and sent directly to the
        provider from your machine. Don't use this setup on a shared or public deployment.
      </p>
    </main>
  );
}
