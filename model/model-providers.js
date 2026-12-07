const freeModels = require("./catalog-free");
const frontierModels = require("./catalog-frontier");
const proModels = require("./catalog-openrouter-pro");
const specialModels = require("./catalog-special");

const CATALOG = [...freeModels, ...frontierModels, ...proModels, ...specialModels];

const PROVIDERS = {
  openrouter: { id: "openrouter", name: "OpenRouter (Đa model / Free)", baseUrl: "https://openrouter.ai/api/v1", format: "openai", hint: "openrouter.ai/keys", testModel: "deepseek/deepseek-r1:free" },
  gemini: { id: "gemini", name: "Google Gemini (AI Studio)", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", format: "openai", hint: "aistudio.google.com/apikey", testModel: "gemini-2.5-flash" },
  groq: { id: "groq", name: "Groq Cloud (Siêu tốc Free)", baseUrl: "https://api.groq.com/openai/v1", format: "openai", hint: "console.groq.com/keys", testModel: "llama-3.1-8b-instant" },
  deepseek: { id: "deepseek", name: "DeepSeek Direct", baseUrl: "https://api.deepseek.com/v1", format: "openai", hint: "platform.deepseek.com", testModel: "deepseek-chat" },
  openai: { id: "openai", name: "OpenAI (GPT / o3 / o4)", baseUrl: "https://api.openai.com/v1", format: "openai", hint: "platform.openai.com/api-keys", testModel: "gpt-4o-mini" },
  anthropic: { id: "anthropic", name: "Anthropic Claude", baseUrl: "https://api.anthropic.com/v1", format: "anthropic", hint: "console.anthropic.com", testModel: "claude-3-5-haiku-latest" },
  custom: { id: "custom", name: "Custom OpenAI Endpoint", baseUrl: "", format: "openai", hint: "URL bất kỳ / Ollama", testModel: "" }
};

function getProvider(id) {
  return PROVIDERS[id] || PROVIDERS.custom;
}

function listProviders() {
  return Object.values(PROVIDERS);
}

function toOpenRouterSlug(providerId, modelId) {
  if (modelId.includes("/")) return modelId;
  if (providerId === "openai") return "openai/" + modelId;
  if (providerId === "gemini") return "google/" + modelId;
  if (providerId === "deepseek") return "deepseek/" + modelId;
  if (providerId === "anthropic") return "anthropic/" + modelId.replace(/-latest$/, "").replace(/-\d{8}$/, "");
  if (providerId === "groq") return "meta-llama/" + modelId;
  return modelId;
}

function buildUpstreamRequest(account, modelId, body) {
  const prov = getProvider(account.provider);
  const rawBase = String(account.baseUrl || prov.baseUrl || "").replace(/\/+$/, "");
  if (!rawBase) throw new Error("Thiếu Base URL cho " + account.provider);
  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (prov.format === "anthropic") {
    const sys = [];
    const msgs = [];
    for (const m of messages) {
      if (!m || !m.role) continue;
      if (m.role === "system") { sys.push(String(m.content || "")); continue; }
      msgs.push({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "") });
    }
    const payload = { model: modelId, max_tokens: Number(body.max_tokens) || 4096, stream: !!body.stream, messages: msgs };
    if (sys.length) payload.system = sys.join("\n\n");
    return {
      format: "anthropic",
      url: rawBase + "/messages",
      headers: { "Content-Type": "application/json", "x-api-key": account.secret, "anthropic-version": "2023-06-01" },
      body: JSON.stringify(payload)
    };
  }
  const headers = { "Content-Type": "application/json", "Authorization": "Bearer " + account.secret };
  if (account.provider === "openrouter") {
    headers["HTTP-Referer"] = "https://ruaxbonz.com";
    headers["X-Title"] = "ruaxbonz Zalo AI";
  }
  return {
    format: "openai",
    url: rawBase + "/chat/completions",
    headers,
    body: JSON.stringify(Object.assign({}, body, { model: modelId, messages }))
  };
}

module.exports = { CATALOG, PROVIDERS, getProvider, listProviders, toOpenRouterSlug, buildUpstreamRequest };
