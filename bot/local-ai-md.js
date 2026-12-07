(() => {
  if (typeof window === "undefined") return;

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  async function cpText(txt, btn) {
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(txt);
      if (btn) {
        const old = btn.textContent;
        btn.textContent = "Đã copy";
        setTimeout(() => { btn.textContent = old; }, 1400);
      }
    } catch {}
  }

  function highlightCode(raw) {
    const src = String(raw || "");
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|(["'`](?:\\.|[^"'`\\\n])*["'`])|\b(const|let|var|function|return|if|else|for|while|async|await|import|from|export|class|new|try|catch|def|elif|True|False|None|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE)\b|\b(\d+(?:\.\d+)?)\b/g;
    let out = "";
    let last = 0;
    for (const m of src.matchAll(re)) {
      if (m.index > last) out += esc(src.slice(last, m.index));
      const full = m[0];
      if (m[1]) out += '<span class="rb-hl-com">' + esc(full) + '</span>';
      else if (m[2]) out += '<span class="rb-hl-str">' + esc(full) + '</span>';
      else if (m[3]) out += '<span class="rb-hl-kw">' + esc(full) + '</span>';
      else if (m[4]) out += '<span class="rb-hl-num">' + esc(full) + '</span>';
      last = m.index + full.length;
    }
    if (last < src.length) out += esc(src.slice(last));
    return out;
  }

  function inlineFmt(raw) {
    const tokens = [];
    let s = String(raw || "").replace(/`([^`\n]+)`/g, (_m, c) => {
      const idx = tokens.length;
      tokens.push('<code class="rb-md-inl">' + esc(c) + '</code>');
      return "\u0000CODE" + idx + "\u0000";
    });
    s = esc(s)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a class="rb-md-lnk" href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/__([^_\n]+)__/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/~~([^~\n]+)~~/g, "<del>$1</del>");
    return s.replace(/\u0000CODE(\d+)\u0000/g, (_m, i) => tokens[Number(i)] || "");
  }

  function renderProse(raw) {
    const lines = String(raw || "").replace(/^%{2,}$/gm, "").split(/\r?\n/);
    const out = [];
    let listType = "";
    let tblRows = [];

    const flushList = () => {
      if (listType) { out.push("</" + listType + ">"); listType = ""; }
    };
    const flushTable = () => {
      if (!tblRows.length) return;
      const body = tblRows.filter((r) => !/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/.test(r));
      let h = '<div class="rb-md-tblw"><table class="rb-md-tbl">';
      body.forEach((row, idx) => {
        const cells = row.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        const tag = idx === 0 ? "th" : "td";
        h += "<tr>" + cells.map((c) => "<" + tag + ">" + inlineFmt(c) + "</" + tag + ">").join("") + "</tr>";
      });
      h += "</table></div>";
      out.push(h);
      tblRows = [];
    };

    for (const line of lines) {
      const tr = line.trim();
      if (/^\|.+\|$/.test(tr)) {
        flushList();
        tblRows.push(tr);
        continue;
      }
      flushTable();

      if (!tr) { flushList(); continue; }
      if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(tr)) { flushList(); out.push('<hr class="rb-md-hr">'); continue; }

      const hm = tr.match(/^(#{1,6})\s+(.+)$/);
      if (hm) {
        flushList();
        const lvl = Math.min(3, hm[1].length);
        out.push('<div class="rb-md-h rb-md-h' + lvl + '">' + inlineFmt(hm[2]) + '</div>');
        continue;
      }

      if (tr.startsWith(">")) {
        flushList();
        out.push('<blockquote class="rb-md-qt">' + inlineFmt(tr.replace(/^>\s?/, "")) + '</blockquote>');
        continue;
      }

      const ul = tr.match(/^[-*•]\s+(.+)$/);
      if (ul) {
        if (listType !== "ul") { flushList(); listType = "ul"; out.push('<ul class="rb-md-ul">'); }
        out.push("<li>" + inlineFmt(ul[1]) + "</li>");
        continue;
      }

      const ol = tr.match(/^\d+[.)]\s+(.+)$/);
      if (ol) {
        if (listType !== "ol") { flushList(); listType = "ol"; out.push('<ol class="rb-md-ol">'); }
        out.push("<li>" + inlineFmt(ol[1]) + "</li>");
        continue;
      }

      flushList();
      out.push('<p class="rb-md-p">' + inlineFmt(tr) + '</p>');
    }
    flushList();
    flushTable();
    return out.join("");
  }

  window.__rbRenderAiMd = function (container, rawText) {
    if (!container) return;
    const text = String(rawText || "");
    if (!text.trim()) {
      container.innerHTML = '<span class="rb-r9-muted">Đang suy nghĩ...</span>';
      return;
    }
    container.replaceChildren();
    const fenceRe = /```([a-zA-Z0-9_+#.-]*)\r?\n([\s\S]*?)(?:```|$)/g;
    let last = 0;
    for (const m of text.matchAll(fenceRe)) {
      if (m.index > last) {
        const prose = text.slice(last, m.index);
        if (prose.trim()) {
          const d = document.createElement("div");
          d.className = "rb-md-prose";
          d.innerHTML = renderProse(prose);
          container.appendChild(d);
        }
      }
      const lang = (m[1] || "code").toUpperCase();
      const codeRaw = (m[2] || "").replace(/\r?\n$/, "");
      const box = document.createElement("div");
      box.className = "rb-md-code";
      box.innerHTML =
        '<div class="rb-md-codeh"><span>' + esc(lang) + '</span><button type="button" class="rb-ai-mini" data-cp>Copy code</button></div>' +
        '<pre class="rb-md-pre"><code>' + highlightCode(codeRaw) + '</code></pre>';
      box.querySelector("[data-cp]").onclick = (ev) => cpText(codeRaw, ev.target);
      container.appendChild(box);
      last = m.index + m[0].length;
    }
    if (last < text.length) {
      const tail = text.slice(last);
      if (tail.trim()) {
        const d = document.createElement("div");
        d.className = "rb-md-prose";
        d.innerHTML = renderProse(tail);
        container.appendChild(d);
      }
    }
  };
})();
