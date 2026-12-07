const PRESETS = {
  xkiro: {
    id: "xkiro",
    name: "xKiro AI",
    baseUrl: "https://api.xkiro.com/v1",
    format: "openai",
    needKey: true,
    keyPlaceholder: "Dán xKiro API Key (sk-xt-...)",
    hint: "xKiro · tự kéo danh sách model qua /v1/models",
    defaultModels: ["openai/gpt-4o-mini", "google/gemini-2.5-flash", "anthropic/claude-3-5-sonnet"]
  },
  "9router": {
    id: "9router",
    name: "9Router",
    baseUrl: "http://127.0.0.1:20128/v1",
    format: "openai",
    needKey: false,
    keyPlaceholder: "API Key 9Router (bỏ trống nếu chạy local không khoá)",
    hint: "Mặc định http://127.0.0.1:20128/v1 · tự kéo model & combo đang bật",
    defaultModels: ["iflow/qwen3-coder-plus", "gemini/gemini-2.5-flash"]
  },
  gemini: {
    id: "gemini",
    name: "Gemini Chính hãng",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    format: "openai",
    needKey: true,
    keyPlaceholder: "Dán Google AI Studio Key (AIza...)",
    hint: "aistudio.google.com/apikey",
    defaultModels: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.5-flash-lite", "gemini-2.0-flash"]
  },
  openai: {
    id: "openai",
    name: "ChatGPT Chính hãng",
    baseUrl: "https://api.openai.com/v1",
    format: "openai",
    needKey: true,
    keyPlaceholder: "Dán OpenAI API Key (sk-...)",
    hint: "platform.openai.com/api-keys",
    defaultModels: ["gpt-4o-mini", "gpt-4o", "gpt-4.1", "gpt-4.1-mini", "o4-mini"]
  },
  claude: {
    id: "claude",
    name: "Claude Chính hãng",
    baseUrl: "https://api.anthropic.com/v1",
    format: "anthropic",
    needKey: true,
    keyPlaceholder: "Dán Anthropic API Key (sk-ant-...)",
    hint: "console.anthropic.com",
    defaultModels: ["claude-sonnet-4-20250514", "claude-3-5-haiku-latest", "claude-3-7-sonnet-latest"]
  },
  custom: {
    id: "custom",
    name: "Custom OpenAI API",
    baseUrl: "",
    format: "openai",
    needKey: false,
    keyPlaceholder: "Dán API Key (nếu endpoint yêu cầu)",
    hint: "OpenRouter, Groq, DeepSeek, Ollama hoặc Gateway bất kỳ",
    defaultModels: []
  }
};

function getPreset(id) {
  return PRESETS[id] || PRESETS.custom;
}

function listPresets() {
  return Object.values(PRESETS);
}

function buildChatRequest(conn, modelId, body) {
  const preset = getPreset(conn.type || conn.provider);
  const rawBase = String(conn.baseUrl || preset.baseUrl || "").replace(/\/+$/, "");
  if (!rawBase) throw new Error("Thiếu Base URL cho kết nối " + conn.name);
  const format = conn.format || preset.format || "openai";
  const secret = String(conn.secret || "").trim();
  const messages = Array.isArray(body.messages) ? body.messages : [];

  if (format === "anthropic") {
    const sys = [];
    const msgs = [];
    for (const m of messages) {
      if (!m || !m.role) continue;
      if (m.role === "system") { sys.push(String(m.content || "")); continue; }
      msgs.push({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "") });
    }
    const payload = { model: modelId, max_tokens: Number(body.max_tokens) || 4096, stream: !!body.stream, messages: msgs };
    if (sys.length) payload.system = sys.join("\n\n");
    const headers = { "Content-Type": "application/json", "anthropic-version": "2023-06-01" };
    if (secret) headers["x-api-key"] = secret;
    return { format: "anthropic", url: rawBase + "/messages", headers, body: JSON.stringify(payload) };
  }

  const headers = { "Content-Type": "application/json" };
  if (secret) headers["Authorization"] = "Bearer " + secret;
  return {
    format: "openai",
    url: rawBase + "/chat/completions",
    headers,
    body: JSON.stringify(Object.assign({}, body, { model: modelId, messages }))
  };
}

function buildModelsRequest(conn) {
  const preset = getPreset(conn.type || conn.provider);
  const rawBase = String(conn.baseUrl || preset.baseUrl || "").replace(/\/+$/, "");
  if (!rawBase) throw new Error("Thiếu Base URL");
  const format = conn.format || preset.format || "openai";
  const secret = String(conn.secret || "").trim();
  const headers = { "Accept": "application/json", "User-Agent": "ruaxbonz-ai" };
  if (format === "anthropic") {
    headers["anthropic-version"] = "2023-06-01";
    if (secret) headers["x-api-key"] = secret;
  } else if (secret) {
    headers["Authorization"] = "Bearer " + secret;
  }
  return { url: rawBase + "/models", headers };
}

module.exports = { PRESETS, getPreset, listPresets, buildChatRequest, buildModelsRequest };
