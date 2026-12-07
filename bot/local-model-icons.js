(() => {
  if (typeof window === "undefined") return;

  window.__rbIconMap = window.__rbIconMap || {};

  window.__rbSyncIcons = function (icons) {
    if (icons && typeof icons === "object") {
      window.__rbIconMap = Object.assign({}, window.__rbIconMap, icons);
    }
  };

  window.__rbModelIcon = function (modelOrId, size = 28) {
    const id = typeof modelOrId === "string" ? modelOrId : ((modelOrId && modelOrId.id) || "");
    const prov = typeof modelOrId === "object" && modelOrId ? (modelOrId.provider || "") : "";
    let key = "gemini";
    if (prov === "openai" || /^(gpt-|o[134](-|$)|openai\/)/i.test(id)) key = "openai";
    else if (id === "ai-hub" || id === "hub") key = "ai-hub";
    else if (id === "claude") key = "claude";
    else if (id === "zalo") key = "zalo";
    else if (id === "telegram") key = "telegram";

    const uri = window.__rbIconMap && window.__rbIconMap[key];
    if (uri) {
      return '<img class="rb-mod-img" src="' + uri + '" alt="' + key + '" style="width:' + size + 'px;height:' + size + 'px;border-radius:' + Math.max(6, Math.round(size * 0.28)) + 'px;object-fit:cover;flex-shrink:0">';
    }
    const bg = key === "openai" ? "linear-gradient(135deg,#10a37f,#059669)" : "linear-gradient(135deg,#2563eb,#38bdf8,#a855f7)";
    const lbl = key === "openai" ? "GPT" : (key === "ai-hub" ? "AI" : "G");
    return '<span class="rb-mod-ico" style="width:' + size + 'px;height:' + size + 'px;background:' + bg + ';font-size:' + Math.max(9, Math.round(size * 0.42)) + 'px;font-weight:800;color:#fff">' + lbl + '</span>';
  };
})();
