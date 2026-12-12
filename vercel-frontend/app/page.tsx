"use client";

import { useState, useEffect, useCallback } from "react";

type Setting = {
  id: string;
  name: string;
  type: "boolean" | "number" | "mode";
  value: boolean | number | string;
  min?: number;
  max?: number;
  options?: string[];
};

type Module = {
  id: string;
  name: string;
  category: string;
  enabled: boolean;
  settings: Setting[];
};

export default function ModWebGui() {
  const [mode, setMode] = useState<"local" | "remote">("local");
  const [endpoint, setEndpoint] = useState("http://127.0.0.1:8765");
  const [token, setToken] = useState("");
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [activeCategory, setActiveCategory] = useState("All");

  const baseUrl = (mode === "local" ? "http://127.0.0.1:8765" : endpoint).replace(/\/$/, "");

  const fetchState = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setModules(data.modules ?? []);
      setConnected(true);
    } catch (err) {
      setConnected(false);
      setError(err instanceof Error ? err.message : "Connection failed");
    }
  }, [baseUrl, token]);

  useEffect(() => {
    const savedToken = localStorage.getItem("mod_gui_token");
    const savedRemote = localStorage.getItem("mod_gui_remote");
    if (savedToken) setToken(savedToken);
    if (savedRemote) setEndpoint(savedRemote);
  }, []);

  const handleConnect = () => {
    localStorage.setItem("mod_gui_token", token);
    if (mode === "remote") localStorage.setItem("mod_gui_remote", endpoint);
    fetchState();
  };

  const toggleModule = async (id: string, enabled: boolean) => {
    setModules((prev) => prev.map((m) => (m.id === id ? { ...m, enabled } : m)));
    await fetch(`${baseUrl}/api/module/toggle`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id, enabled }),
    });
  };

  const updateSetting = async (moduleId: string, settingId: string, value: boolean | number | string) => {
    setModules((prev) =>
      prev.map((m) =>
        m.id === moduleId
          ? { ...m, settings: m.settings.map((s) => (s.id === settingId ? { ...s, value } : s)) }
          : m
      )
    );
    await fetch(`${baseUrl}/api/setting/update`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ moduleId, settingId, value }),
    });
  };

  const categories = ["All", ...Array.from(new Set(modules.map((m) => m.category)))];
  const visibleModules =
    activeCategory === "All" ? modules : modules.filter((m) => m.category === activeCategory);

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-xl font-semibold">Minecraft Mod Web GUI</h1>
            <p className="text-sm text-zinc-400">
              Status:{" "}
              <span className={connected ? "text-emerald-400" : "text-amber-400"}>
                {connected ? "Connected" : "Disconnected"}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as "local" | "remote")}
              className="bg-zinc-900 border border-zinc-700 rounded px-3 py-1.5 text-sm"
            >
              <option value="local">Local (127.0.0.1:8765)</option>
              <option value="remote">Remote (Tunnel URL)</option>
            </select>

            {mode === "remote" && (
              <input
                type="text"
                placeholder="https://xxxx.trycloudflare.com"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                className="bg-zinc-900 border border-zinc-700 rounded px-3 py-1.5 text-sm w-64"
              />
            )}

            <input
              type="password"
              placeholder="Bridge Token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="bg-zinc-900 border border-zinc-700 rounded px-3 py-1.5 text-sm w-44"
            />

            <button
              onClick={handleConnect}
              className="bg-indigo-600 hover:bg-indigo-500 px-4 py-1.5 rounded text-sm font-medium"
            >
              Connect
            </button>
          </div>
        </header>

        {error && (
          <div className="bg-red-950/60 border border-red-800 text-red-200 px-4 py-2 rounded text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-2 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1 rounded text-sm ${
                activeCategory === cat ? "bg-indigo-600 text-white" : "bg-zinc-900 text-zinc-400"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleModules.map((mod) => (
            <div key={mod.id} className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-medium">{mod.name}</h2>
                  <span className="text-xs text-zinc-500">{mod.category}</span>
                </div>
                <button
                  onClick={() => toggleModule(mod.id, !mod.enabled)}
                  className={`px-3 py-1 rounded text-xs font-medium ${
                    mod.enabled ? "bg-emerald-600 text-white" : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  {mod.enabled ? "ON" : "OFF"}
                </button>
              </div>

              {mod.settings.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-zinc-800">
                  {mod.settings.map((s) => (
                    <div key={s.id} className="flex items-center justify-between text-sm gap-4">
                      <span className="text-zinc-300">{s.name}</span>

                      {s.type === "boolean" && (
                        <input
                          type="checkbox"
                          checked={Boolean(s.value)}
                          onChange={(e) => updateSetting(mod.id, s.id, e.target.checked)}
                        />
                      )}

                      {s.type === "number" && (
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={s.min ?? 0}
                            max={s.max ?? 100}
                            step="0.1"
                            value={Number(s.value)}
                            onChange={(e) => updateSetting(mod.id, s.id, parseFloat(e.target.value))}
                          />
                          <span className="text-xs text-zinc-400 w-10 text-right">{String(s.value)}</span>
                        </div>
                      )}

                      {s.type === "mode" && (
                        <select
                          value={String(s.value)}
                          onChange={(e) => updateSetting(mod.id, s.id, e.target.value)}
                          className="bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs"
                        >
                          {(s.options ?? []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
