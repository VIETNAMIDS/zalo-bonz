const geminiModels = require("./catalog-gemini");
const chatgptModels = require("./catalog-chatgpt");

const CATALOG = [...geminiModels, ...chatgptModels];

const PROVIDERS = {
  gemini: { id: "gemini", name: "Google Gemini (AI Studio)", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", format: "openai", hint: "aistudio.google.com/apikey", testModel: "gemini-2.5-flash" },
  openai: { id: "openai", name: "ChatGPT (OpenAI API)", baseUrl: "https://api.openai.com/v1", format: "openai", hint: "platform.openai.com/api-keys", testModel: "gpt-4o-mini" }
};

function getProvider(id) {
  return PROVIDERS[id] || PROVIDERS.gemini;
}

function listProviders() {
  return Object.values(PROVIDERS);
}

function buildUpstreamRequest(account, modelId, body) {
  const prov = getProvider(account.provider);
  const rawBase = String(account.baseUrl || prov.baseUrl || "").replace(/\/+$/, "");
  if (!rawBase) throw new Error("Thiếu Base URL cho " + account.provider);
  const messages = Array.isArray(body.messages) ? body.messages : [];
  return {
    format: "openai",
    url: rawBase + "/chat/completions",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + account.secret },
    body: JSON.stringify(Object.assign({}, body, { model: modelId, messages }))
  };
}

module.exports = { CATALOG, PROVIDERS, getProvider, listProviders, buildUpstreamRequest };
