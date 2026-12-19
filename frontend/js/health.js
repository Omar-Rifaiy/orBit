import { checkHealth } from "./api.js";

export async function refreshHealth(node) {
  try {
    const payload = await checkHealth();
    const ok = payload?.status === "success";
    node.dataset.state = ok ? "ok" : "down";
    node.textContent = "";
    const dot = document.createElement("span");
    dot.className = "health-dot";
    dot.setAttribute("aria-hidden", "true");
    node.append(dot, ok ? " Engine connected" : " Engine status unknown");
    return ok;
  } catch {
    node.dataset.state = "down";
    node.textContent = "";
    const dot = document.createElement("span");
    dot.className = "health-dot";
    dot.setAttribute("aria-hidden", "true");
    node.append(dot, " Backend unreachable");
    return false;
  }
}

export function watchHealth(node) {
  refreshHealth(node);
  window.setInterval(() => refreshHealth(node), 12000);
}
