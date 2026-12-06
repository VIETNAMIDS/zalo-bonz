const toggle = document.querySelector("#toggle");
const statusLabel = document.querySelector("#status");
const languages = [...document.querySelectorAll("[data-lang]")];
const controls = [toggle, ...languages];
const labels = {
  off: "Bot đang tắt",
  connecting: "Đang kết nối Zalo",
  ready: "Bot đang hoạt động",
  offline: "Chưa kết nối được ruaxbonz Web ở cổng 3456",
};
let state;
let busy = false;
let revision = 0;

async function refresh(change) {
  if (busy) return;
  const version = ++revision;
  if (change) {
    busy = true;
    controls.forEach(button => { button.disabled = true; });
  }
  try {
    const response = await fetch("/settings", change && {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(change),
    });
    if (!response.ok) throw new Error();
    const next = await response.json();
    if (version !== revision) return;
    state = next;
    statusLabel.textContent = labels[state.status];
    toggle.textContent = state.enabled ? "Tắt bot" : "Bật bot";
    toggle.setAttribute("aria-pressed", String(state.enabled));
    languages.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.lang === state.language)));
  } catch {
    if (version === revision) statusLabel.textContent = "Không cập nhật được bảng điều khiển.";
  } finally {
    if (change) busy = false;
    if (version === revision) controls.forEach(button => { button.disabled = !state; });
  }
}
toggle.onclick = () => refresh({ enabled: !state.enabled });
languages.forEach(button => { button.onclick = () => refresh({ language: button.dataset.lang }); });
refresh();
setInterval(refresh, 2000);
