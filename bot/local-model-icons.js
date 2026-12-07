(() => {
  if (typeof window === "undefined") return;

  window.__rbIconMap = window.__rbIconMap || {};

  window.__rbSyncIcons = function (icons) {
    if (icons && typeof icons === "object") {
      window.__rbIconMap = Object.assign({}, window.__rbIconMap, icons);
    }
  };

  function resolveKey(modelOrId) {
    const id = typeof modelOrId === "string" ? modelOrId : ((modelOrId && (modelOrId.type || modelOrId.provider || modelOrId.id)) || "");
    const raw = id.toLowerCase();
    if (raw === "xkiro" || raw.includes("xkiro")) return "xkiro";
    if (raw === "9router" || raw.includes("9router")) return "9router";
    if (raw === "openai" || /^(gpt-|o[134](-|$)|openai\/)/i.test(raw)) return "openai";
    if (raw === "claude" || /^(claude-|anthropic\/)/i.test(raw)) return "claude";
    if (raw === "gemini" || /^(gemini-|google\/|gemma)/i.test(raw)) return "gemini";
    if (raw === "zalo") return "zalo";
    if (raw === "telegram") return "telegram";
    if (raw === "ai-hub" || raw === "hub" || raw === "custom") return "ai-hub";
    return "ai-hub";
  }

  window.__rbModelIcon = function (modelOrId, size = 28) {
    const key = resolveKey(modelOrId);
    const uri = window.__rbIconMap && window.__rbIconMap[key];
    if (uri) {
      return '<img class="rb-mod-img" src="' + uri + '" alt="' + key + '" style="width:' + size + 'px;height:' + size + 'px;border-radius:' + Math.max(6, Math.round(size * 0.28)) + 'px;object-fit:cover;flex-shrink:0">';
    }
    const colors = {
      xkiro: "linear-gradient(135deg,#4338ca,#06b6d4)",
      "9router": "linear-gradient(135deg,#2563eb,#38bdf8)",
      openai: "linear-gradient(135deg,#10a37f,#059669)",
      claude: "linear-gradient(135deg,#ea580c,#d97757)",
      gemini: "linear-gradient(135deg,#2563eb,#9333ea)",
      "ai-hub": "linear-gradient(135deg,#4f46e5,#06b6d4)"
    };
    const labels = { xkiro: "XK", "9router": "9R", openai: "GPT", claude: "CL", gemini: "GM", "ai-hub": "AI" };
    return '<span class="rb-mod-ico" style="width:' + size + 'px;height:' + size + 'px;background:' + (colors[key] || colors["ai-hub"]) + ';font-size:' + Math.max(9, Math.round(size * 0.4)) + 'px;font-weight:800;color:#fff">' + (labels[key] || "AI") + '</span>';
  };
})();
