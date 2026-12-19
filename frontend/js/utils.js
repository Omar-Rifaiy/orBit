export function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function formatNumber(value, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  const n = Number(value);
  if (Number.isInteger(n)) return String(n);
  return n.toLocaleString(undefined, {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  });
}

export function parseNonNegative(raw) {
  if (raw === "" || raw === null || raw === undefined) {
    return { ok: false, value: null, message: "A value is required." };
  }
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    return { ok: false, value: null, message: "Enter a finite number." };
  }
  if (value < 0) {
    return { ok: false, value: null, message: "Values cannot be negative." };
  }
  return { ok: true, value };
}

export function sum(list) {
  return list.reduce((total, item) => total + Number(item || 0), 0);
}

export function nearlyEqual(a, b) {
  return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
}

export function methodLabel(id) {
  if (id === "north_west") return "North-West Corner";
  if (id === "minimum_cost") return "Minimum Cost";
  if (id === "vogel") return "Vogel's Approximation";
  return id || "Unknown method";
}

export function cellKey(i, j) {
  return `${i}:${j}`;
}

export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function createId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
