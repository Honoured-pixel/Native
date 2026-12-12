class PikaBridge {
  constructor() {
    const params = new URLSearchParams(window.location.search);
    const queryApi = params.get("api");
    const savedApi = localStorage.getItem("pika_bridge_api");

    this.apiBase = (queryApi || savedApi || "http://127.0.0.1:8081").replace(/\/+$/, "");
    this.token = localStorage.getItem("pika_bridge_token") || "";
    this.connected = false;
    this.lastStatus = null;

    if (queryApi) {
      localStorage.setItem("pika_bridge_api", this.apiBase);
    }
  }

  setConfig(apiBase, token) {
    this.apiBase = apiBase.trim().replace(/\/+$/, "");
    localStorage.setItem("pika_bridge_api", this.apiBase);
    if (typeof token === "string") {
      this.token = token.trim();
      localStorage.setItem("pika_bridge_token", this.token);
    }
  }

  async autoDetect() {
    const candidates = [
      this.apiBase,
      "http://127.0.0.1:8081",
      "http://localhost:8081",
      "http://127.0.0.1:8080",
      "http://localhost:8080",
    ];
    for (const url of [...new Set(candidates)]) {
      try {
        const res = await fetch(`${url}/api/status`, {
          method: "GET",
          headers: this.buildHeaders(),
          signal: AbortSignal.timeout(1500),
        });
        if (res.ok) {
          this.setConfig(url);
          return url;
        }
      } catch (_) {}
    }
    return null;
  }

  buildHeaders(extra = {}) {
    const headers = { ...extra };
    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }
    return headers;
  }

  async request(path, { method = "GET", body = null } = {}) {
    const opts = {
      method,
      headers: this.buildHeaders(body !== null ? { "Content-Type": "application/json" } : {}),
    };
    if (body !== null) {
      opts.body = JSON.stringify(body);
    }

    const res = await fetch(`${this.apiBase}${path}`, opts);
    const text = await res.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { success: res.ok, raw: text };
    }
    if (!res.ok) {
      throw new Error(data.message || `HTTP ${res.status} on ${path}`);
    }
    return data;
  }

  async getStatus() {
    const data = await this.request("/api/status");
    this.connected = true;
    this.lastStatus = data;
    return data;
  }

  async login(username, password) {
    const data = await this.request("/api/login", {
      method: "POST",
      body: { username, password },
    });
    if (data.token) {
      this.token = data.token;
      localStorage.setItem("pika_bridge_token", data.token);
    }
    return data;
  }

  logout() {
    this.token = "";
    localStorage.removeItem("pika_bridge_token");
    return this.request("/api/logout", { method: "POST" });
  }

  getModules() {
    return this.request("/api/modules");
  }

  getSettings(moduleName) {
    return this.request(`/api/settings?module=${encodeURIComponent(moduleName)}`);
  }

  toggleModule(moduleName, enabled) {
    return this.request("/api/toggle", {
      method: "POST",
      body: { module: moduleName, enabled: String(Boolean(enabled)) },
    });
  }

  updateSetting(moduleName, settingName, value) {
    // ABSADA readRequestFields converts values to string; objects are JSON-encoded
    const wireValue = typeof value === "object" && value !== null ? JSON.stringify(value) : String(value);
    return this.request("/api/update-setting", {
      method: "POST",
      body: { module: moduleName, setting: settingName, value: wireValue },
    });
  }

  setKeybind(moduleName, settingName, keyCode) {
    return this.request("/api/keybind", {
      method: "POST",
      body: { module: moduleName, setting: settingName, action: "set_key", keyCode },
    });
  }

  resetKeybind(moduleName, settingName) {
    return this.request("/api/keybind", {
      method: "POST",
      body: { module: moduleName, setting: settingName, action: "reset" },
    });
  }

  toggleKeybindMode(moduleName, settingName) {
    return this.request("/api/update-keybind-mode", {
      method: "POST",
      body: { module: moduleName, setting: settingName },
    });
  }

  listConfigs() { return this.request("/api/list-configs"); }
  currentConfig() { return this.request("/api/current-config"); }
  saveConfig(name) { return this.request("/api/save-config", { method: "POST", body: { name } }); }
  loadConfig(name) { return this.request("/api/load-config", { method: "POST", body: { name } }); }
  deleteConfig(name) { return this.request("/api/delete-config", { method: "POST", body: { name } }); }

  listCloudConfigs() { return this.request("/api/cloud-configs"); }
  loadCloudConfig(file) { return this.request("/api/cloud-config-load", { method: "POST", body: { file } }); }
  uploadCloudConfig(config, title, description) {
    return this.request("/api/cloud-config-upload", {
      method: "POST",
      body: { config, title, description },
    });
  }

  getAccountStatus() { return this.request("/api/account/status"); }
  getDiscordStatus() { return this.request("/api/discord/status"); }
  getDiscordAuthUrl() { return this.request("/api/discord/authurl"); }
  resetDiscord() { return this.request("/api/discord/reset", { method: "POST" }); }
  selfDestruct() { return this.request("/api/selfdestruct", { method: "POST" }); }
}

window.pikaBridge = new PikaBridge();