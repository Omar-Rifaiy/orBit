import { API_BASE, ENDPOINTS } from "./config.js";

export class ApiError extends Error {
  constructor(message, { status = 0, payload = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

function stringifyDetail(detail) {
  if (
    typeof detail === "string" &&
    detail.trim() &&
    detail !== "[object Object]"
  ) {
    return detail;
  }
  if (Array.isArray(detail)) {
    const parts = detail
      .map(
        (item) =>
          item?.msg || item?.message || (typeof item === "string" ? item : ""),
      )
      .filter(Boolean);
    if (parts.length) return parts.join(" ");
  }
  return null;
}

function extractMessage(payload, fallback) {
  if (!payload) return fallback;
  return (
    stringifyDetail(payload.details?.detail) ||
    stringifyDetail(payload.detail) ||
    stringifyDetail(payload.message) ||
    fallback
  );
}

async function request(path, { method = "GET", body } = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Could not reach the Node.js backend. Confirm it is running at http://127.0.0.1:3000.",
      { status: 0 },
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      extractMessage(payload, `Request failed (${response.status}).`),
      {
        status: response.status,
        payload,
      },
    );
  }

  return payload;
}

export function checkHealth() {
  return request(ENDPOINTS.health);
}

export function validateProblem(problem) {
  return request(ENDPOINTS.validate, { method: "POST", body: problem });
}

export function balanceProblem(problem) {
  return request(ENDPOINTS.balance, { method: "POST", body: problem });
}

export function solveInitial(method, problem, optimize) {
  return request(ENDPOINTS.initial, {
    method: "POST",
    body: { method, optimize, problem },
  });
}

export function solveSteppingStone(problem, initialAllocations) {
  return request(ENDPOINTS.steppingStone, {
    method: "POST",
    body: {
      problem,
      initial_allocations: initialAllocations,
    },
  });
}
