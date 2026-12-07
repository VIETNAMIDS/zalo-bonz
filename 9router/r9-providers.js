const PROVIDERS = {
  openrouter: {
    id: "openrouter",
    name: "OpenRouter",
    authModes: ["oauth", "apikey"],
    baseUrl: "https://openrouter.ai/api/v1",
    format: "openai",
    testModel: "deepseek/deepseek-r1:free",
    models: [
      "deepseek/deepseek-r1:free",
      "deepseek/deepseek-chat-v3-0324:free",
      "meta-llama/llama-3.3-70b-instruct:free",
      "qwen/qwen3-32b:free",
      "google/gemini-2.0-flash-exp:free"
    ]
  },
  gemini: {
    id: "gemini",
    name: "Google Gemini",
    authModes: ["apikey"],
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    format: "openai",
    testModel: "gemini-2.5-flash",
    models: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"]
  },
  groq: {
    id: "groq",
    name: "Groq Cloud",
    authModes: ["apikey"],
    baseUrl: "https://api.groq.com/openai/v1",
    format: "openai",
    testModel: "llama-3.3-70b-versatile",
    models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "qwen-qwq-32b"]
  },
  deepseek: {
    id: "deepseek",
    name: "DeepSeek",
    authModes: ["apikey"],
    baseUrl: "https://api.deepseek.com/v1",
    format: "openai",
    testModel: "deepseek-chat",
    models: ["deepseek-chat", "deepseek-reasoner"]
  },
  openai: {
    id: "openai",
    name: "OpenAI",
    authModes: ["apikey"],
    baseUrl: "https://api.openai.com/v1",
    format: "openai",
    testModel: "gpt-4o-mini",
    models: ["gpt-4o-mini", "gpt-4o", "o4-mini"]
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic Claude",
    authModes: ["apikey"],
    baseUrl: "https://api.anthropic.com/v1",
    format: "anthropic",
    testModel: "claude-3-5-haiku-latest",
    models: ["claude-sonnet-4-20250514", "claude-3-5-haiku-latest"]
  },
  custom: {
    id: "custom",
    name: "Custom OpenAI",
    authModes: ["apikey"],
    baseUrl: "",
    format: "openai",
    testModel: "",
    models: []
  }
};

function getProvider(id) {
  return PROVIDERS[id] || PROVIDERS.custom;
}

function listProviders() {
  return Object.values(PROVIDERS).map((p) => ({
    id: p.id,
    name: p.name,
    authModes: p.authModes.slice(),
    baseUrl: p.baseUrl,
    format: p.format,
    models: p.models.slice()
  }));
}

function buildUpstreamRequest(account, model, body) {
  const prov = getProvider(account.provider);
  const rawBase = String(account.baseUrl || prov.baseUrl || "").replace(/\/+$/, "");
  if (!rawBase) throw new Error("Thiếu Base URL cho provider " + account.provider);
  const cleanMessages = Array.isArray(body.messages) ? body.messages : [];
  if (prov.format === "anthropic") {
    const sysParts = [];
    const msgs = [];
    for (const m of cleanMessages) {
      if (!m || !m.role) continue;
      if (m.role === "system") { sysParts.push(String(m.content || "")); continue; }
      msgs.push({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "") });
    }
    const payload = { model, max_tokens: Number(body.max_tokens) || 4096, stream: !!body.stream, messages: msgs };
    if (sysParts.length) payload.system = sysParts.join("\n\n");
    return {
      format: "anthropic",
      url: rawBase + "/messages",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": account.secret,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify(payload)
    };
  }
  const headers = {
    "Content-Type": "application/json",
    "Authorization": "Bearer " + account.secret
  };
  if (account.provider === "openrouter") {
    headers["HTTP-Referer"] = "https://ruaxbonz.com";
    headers["X-Title"] = "ruaxbonz Zalo 9Router";
  }
  const payload = Object.assign({}, body, { model, messages: cleanMessages });
  return {
    format: "openai",
    url: rawBase + "/chat/completions",
    headers,
    body: JSON.stringify(payload)
  };
}

module.exports = { PROVIDERS, getProvider, listProviders, buildUpstreamRequest };
