(() => {
  if (typeof window === "undefined") return;

  const GEMINI = {
    bg: "linear-gradient(135deg,#2563eb,#38bdf8,#a855f7)",
    svg: '<path fill="#fff" d="M12 3c.9 4.7 4.3 8.1 9 9-4.7.9-8.1 4.3-9 9-.9-4.7-4.3-8.1-9-9 4.7-.9 8.1-4.3 9-9Z"/>'
  };
  const OPENAI = {
    bg: "linear-gradient(135deg,#10a37f,#059669)",
    svg: '<path fill="none" stroke="#fff" stroke-width="1.8" d="M12 4.5a3.5 3.5 0 0 1 6.2 2.2 3.5 3.5 0 0 1 2.1 5.8 3.5 3.5 0 0 1-1.9 6.2 3.5 3.5 0 0 1-6.4.4 3.5 3.5 0 0 1-6.2-2.2 3.5 3.5 0 0 1-2.1-5.8 3.5 3.5 0 0 1 1.9-6.2A3.5 3.5 0 0 1 12 4.5Z"/><circle cx="12" cy="12" r="2.2" fill="#fff"/>'
  };

  window.__rbModelIcon = function (modelOrId, size = 28) {
    const id = typeof modelOrId === "string" ? modelOrId : ((modelOrId && modelOrId.id) || "");
    const prov = typeof modelOrId === "object" && modelOrId ? (modelOrId.provider || "") : "";
    const isOpenAi = prov === "openai" || /^(gpt-|o[134](-|$)|openai\/)/i.test(id);
    const chosen = isOpenAi ? OPENAI : GEMINI;
    return '<span class="rb-mod-ico" style="width:' + size + 'px;height:' + size + 'px;background:' + chosen.bg + '"><svg viewBox="0 0 24 24" width="' + Math.round(size * 0.64) + '" height="' + Math.round(size * 0.64) + '">' + chosen.svg + '</svg></span>';
  };
})();
