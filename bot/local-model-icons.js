(() => {
  if (typeof window === "undefined") return;

  const BRANDS = [
    { match: /^(gpt-|o[134](-|$)|openai\/)/i, key: "openai", bg: "linear-gradient(135deg,#10a37f,#059669)", svg: '<path fill="none" stroke="#fff" stroke-width="1.8" d="M12 4.5a3.5 3.5 0 0 1 6.2 2.2 3.5 3.5 0 0 1 2.1 5.8 3.5 3.5 0 0 1-1.9 6.2 3.5 3.5 0 0 1-6.4.4 3.5 3.5 0 0 1-6.2-2.2 3.5 3.5 0 0 1-2.1-5.8 3.5 3.5 0 0 1 1.9-6.2A3.5 3.5 0 0 1 12 4.5Z"/><circle cx="12" cy="12" r="2.2" fill="#fff"/>' },
    { match: /^(claude-|anthropic\/)/i, key: "claude", bg: "linear-gradient(135deg,#d97757,#c2410c)", svg: '<path fill="#fff" d="M12 3.5 14 9.2l5.5-2.2-3.4 4.8 5.2 2.8-5.7 1.4 1.9 5.5-5.5-3.4-5.5 3.4 1.9-5.5-5.7-1.4 5.2-2.8L4.5 7 10 9.2Z"/>' },
    { match: /^(gemini-|google\/gemini)/i, key: "gemini", bg: "linear-gradient(135deg,#2563eb,#38bdf8,#a855f7)", svg: '<path fill="#fff" d="M12 3c.9 4.7 4.3 8.1 9 9-4.7.9-8.1 4.3-9 9-.9-4.7-4.3-8.1-9-9 4.7-.9 8.1-4.3 9-9Z"/>' },
    { match: /^(gemma|google\/gemma)/i, key: "gemma", bg: "linear-gradient(135deg,#4f46e5,#06b6d4)", svg: '<path fill="#fff" d="M12 3.5 20 9l-8 11.5L4 9l8-5.5Zm0 3.2L7.5 9.8 12 16.3l4.5-6.5L12 6.7Z"/>' },
    { match: /deepseek/i, key: "deepseek", bg: "linear-gradient(135deg,#1d4ed8,#0284c7)", svg: '<path fill="#fff" d="M4.5 13.5c0-4.2 3.6-7.5 8.1-7.5 3.6 0 6.5 2.1 7.4 5.1-1.3-.7-2.6-.7-3.7.1 1.1 2.2.4 5.2-2.2 6.6-2.8 1.5-6.7.6-8.4-1.7 1.1.3 2 .2 2.7-.2-2.2-.3-3.9-1.2-3.9-2.4Zm9.3-3.8a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z"/>' },
    { match: /grok/i, key: "grok", bg: "linear-gradient(135deg,#1e293b,#0f172a)", svg: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="#fff" stroke-width="1.9"/><path stroke="#fff" stroke-width="2" stroke-linecap="round" d="M6.5 17.5 17.5 6.5"/>' },
    { match: /(qwen|qwq)/i, key: "qwen", bg: "linear-gradient(135deg,#7c3aed,#6366f1)", svg: '<path fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" d="M12 4 19 8v8l-7 4-7-4V8l7-4Zm0 4 3.5 2v4L12 16l-3.5-2v-4L12 8Z"/>' },
    { match: /(llama|meta-llama)/i, key: "llama", bg: "linear-gradient(135deg,#0064e0,#0ea5e9)", svg: '<path fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" d="M7.5 16.5c-2 0-3.5-1.7-3.5-4.1 0-3.1 2.1-5.4 4.4-5.4 1.9 0 3 1.4 3.6 3 .6-1.6 1.7-3 3.6-3 2.3 0 4.4 2.3 4.4 5.4 0 2.4-1.5 4.1-3.5 4.1-1.8 0-3-1.4-4.5-4.3-1.5 2.9-2.7 4.3-4.5 4.3Z"/>' },
    { match: /(mistral|codestral|devstral|pixtral|ministral)/i, key: "mistral", bg: "linear-gradient(135deg,#ea580c,#f59e0b)", svg: '<path fill="#fff" d="M4 6h3v3H4V6Zm13 0h3v3h-3V6ZM4 9h6v3H4V9Zm10 0h6v3h-6V9ZM4 12h16v3H4v-3Zm0 3h4v3H4v-3Zm6 0h4v3h-4v-3Zm6 0h4v3h-4v-3Z"/>' },
    { match: /perplexity/i, key: "perplexity", bg: "linear-gradient(135deg,#0d9488,#06b6d4)", svg: '<path fill="none" stroke="#fff" stroke-width="1.8" d="M12 3v18M5.5 6.5 12 12l6.5-5.5M5.5 17.5 12 12l6.5 5.5M5.5 6.5v11h13v-11h-13Z"/>' },
    { match: /cohere|command/i, key: "cohere", bg: "linear-gradient(135deg,#be123c,#fb7185)", svg: '<path fill="#fff" d="M6.5 8.5a4.5 4.5 0 0 1 8.6-1.8c1 2.2-.3 4.6-2.5 5.3l-3.2 1c-2.2.7-2.9 3.6-.8 5a4.5 4.5 0 0 1-2.1-9.5Zm10 4.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z"/>' },
    { match: /nvidia|nemotron/i, key: "nvidia", bg: "linear-gradient(135deg,#65a30d,#16a34a)", svg: '<path fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" d="M4 12c2.5-3.8 5.8-5.5 9.2-5.5 3.6 0 6.1 2.2 6.1 5.2 0 2.9-2.2 5.1-5.1 5.1-2.6 0-4.4-1.7-4.4-4 0-2 1.5-3.4 3.4-3.4 1.6 0 2.7 1 2.7 2.4"/>' },
    { match: /microsoft|phi-4|mai-ds/i, key: "ms", bg: "linear-gradient(135deg,#0284c7,#3b82f6)", svg: '<path fill="#fff" d="M4.5 4.5h6.8v6.8H4.5V4.5Zm8.2 0h6.8v6.8h-6.8V4.5Zm-8.2 8.2h6.8v6.8H4.5v-6.8Zm8.2 0h6.8v6.8h-6.8v-6.8Z"/>' },
    { match: /amazon|nova/i, key: "amazon", bg: "linear-gradient(135deg,#d97706,#f59e0b)", svg: '<path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" d="M12 5.5 7.5 15h9L12 5.5Zm-6 12c3.5 2.4 8.5 2.4 12 0"/>' },
    { match: /(groq|allam|saba)/i, key: "groq", bg: "linear-gradient(135deg,#f97316,#ef4444)", svg: '<path fill="#fff" d="M13.5 3.5 6 13.5h5.2l-1 7 7.8-10h-5.2l.7-7Z"/>' }
  ];

  const DEFAULT_BRAND = {
    bg: "linear-gradient(135deg,#475569,#334155)",
    svg: '<circle cx="12" cy="12" r="6.5" fill="none" stroke="#fff" stroke-width="1.9"/><circle cx="12" cy="12" r="2.2" fill="#fff"/>'
  };

  window.__rbModelIcon = function (modelOrId, size = 28) {
    const id = typeof modelOrId === "string" ? modelOrId : ((modelOrId && modelOrId.id) || "");
    const prov = typeof modelOrId === "object" && modelOrId ? (modelOrId.provider || "") : "";
    let b = BRANDS.find((x) => x.match.test(id));
    if (!b && prov === "groq") b = BRANDS.find((x) => x.key === "groq");
    if (!b && prov === "gemini") b = BRANDS.find((x) => x.key === "gemini");
    if (!b && prov === "openai") b = BRANDS.find((x) => x.key === "openai");
    if (!b && prov === "anthropic") b = BRANDS.find((x) => x.key === "claude");
    if (!b && prov === "deepseek") b = BRANDS.find((x) => x.key === "deepseek");
    const chosen = b || DEFAULT_BRAND;
    return '<span class="rb-mod-ico" style="width:' + size + 'px;height:' + size + 'px;background:' + chosen.bg + '"><svg viewBox="0 0 24 24" width="' + Math.round(size * 0.64) + '" height="' + Math.round(size * 0.64) + '">' + chosen.svg + '</svg></span>';
  };
})();
