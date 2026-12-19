import { MAX_DIM, METHODS, MIN_DIM, PRESETS } from "./config.js";
import { balanceProblem, solveInitial, solveSteppingStone, validateProblem } from "./api.js";
import { currentProblem, loadPreset, patch, state, subscribe } from "./state.js";
import { bindTableau, renderTableau } from "./tableau.js";
import { inspectModel } from "./validate-input.js";
import { renderResults } from "./render-results.js";
import { watchHealth } from "./health.js";
import { clone, escapeHtml, formatNumber, nearlyEqual } from "./utils.js";

const tableauRoot = document.querySelector("#tableau");
const liveRoot = document.querySelector("#live-status");
const messageRoot = document.querySelector("#message");
const resultsRoot = document.querySelector("#results");
const form = document.querySelector("#solve-form");
const busyRegion = document.querySelector("#workspace");

function setBusy(busy) {
  patch({ busy });
  busyRegion.classList.toggle("busy", busy);
  form.querySelectorAll("[data-submit]").forEach((button) => {
    button.disabled = busy;
  });
}

function showMessage(message, messageTone = "info") {
  patch({ message, messageTone });
}

function applyBalancedProblem(data) {
  const previous = {
    sources: clone(state.sources),
    destinations: clone(state.destinations),
    costs: clone(state.costs),
  };

  const dummySource = data.supply.length > previous.sources.length;
  const dummyDest = data.demand.length > previous.destinations.length;

  const sources = data.supply.map((supply, i) => ({
    id: previous.sources[i]?.id || `src-dummy`,
    name: previous.sources[i]?.name || "Dummy source",
    supply,
  }));
  const destinations = data.demand.map((demand, j) => ({
    id: previous.destinations[j]?.id || `dst-dummy`,
    name: previous.destinations[j]?.name || "Dummy destination",
    demand,
  }));

  patch({
    originalBeforeBalance: previous,
    sources,
    destinations,
    costs: data.costs,
    dummySourceIndex: dummySource ? sources.length - 1 : null,
    dummyDestIndex: dummyDest ? destinations.length - 1 : null,
    validation: {
      total_supply: data.total_supply,
      total_demand: data.total_demand,
      is_balanced: data.is_balanced,
    },
  });
  drawTableau();
}

function editFromInput(input) {
  const kind = input.dataset.kind;
  if (kind === "name") {
    if (input.hasAttribute("data-source")) {
      state.sources[Number(input.dataset.source)].name = input.value;
    } else {
      state.destinations[Number(input.dataset.dest)].name = input.value;
    }
    renderLive();
    return;
  }
  if (kind === "supply") {
    state.sources[Number(input.dataset.index)].supply = input.value;
  } else if (kind === "demand") {
    state.destinations[Number(input.dataset.index)].demand = input.value;
  } else if (kind === "cost") {
    state.costs[Number(input.dataset.row)][Number(input.dataset.col)] = input.value;
  }
  renderLive();
}

function addSource() {
  if (state.sources.length >= MAX_DIM) return;
  const n = state.destinations.length;
  state.sources.push({ id: `src-${Date.now()}`, name: `Source ${state.sources.length + 1}`, supply: 0 });
  state.costs.push(Array.from({ length: n }, () => 0));
  patch({ dummySourceIndex: null });
  drawTableau();
}

function addDestination() {
  if (state.destinations.length >= MAX_DIM) return;
  state.destinations.push({
    id: `dst-${Date.now()}`,
    name: `Destination ${state.destinations.length + 1}`,
    demand: 0,
  });
  state.costs.forEach((row) => row.push(0));
  patch({ dummyDestIndex: null });
  drawTableau();
}

function removeSource(index) {
  if (state.sources.length <= MIN_DIM) return;
  state.sources.splice(index, 1);
  state.costs.splice(index, 1);
  patch({ dummySourceIndex: null, result: null });
  drawTableau();
}

function removeDestination(index) {
  if (state.destinations.length <= MIN_DIM) return;
  state.destinations.splice(index, 1);
  state.costs.forEach((row) => row.splice(index, 1));
  patch({ dummyDestIndex: null, result: null });
  drawTableau();
}

async function run(task) {
  if (state.busy) return;
  const check = inspectModel(state);
  if (!check.ok) {
    showMessage(check.errors[0], "error");
    return;
  }

  setBusy(true);
  showMessage("Working with the Node.js backend…", "info");
  try {
    await task(currentProblem());
  } catch (error) {
    showMessage(error.message || "The request failed.", "error");
  } finally {
    setBusy(false);
  }
}

function renderLive() {
  const check = inspectModel(state);
  const tone = !check.ok ? "bad" : check.isBalanced ? "ok" : "warn";
  const balanceLabel = !check.ok ? "Invalid model" : check.isBalanced ? "Balanced" : "Unbalanced";
  liveRoot.innerHTML = `
    <div class="pill-row">
      <span class="pill" data-tone="${tone}">${balanceLabel}</span>
      <span class="pill">Supply ${formatNumber(check.supplyTotal)}</span>
      <span class="pill">Demand ${formatNumber(check.demandTotal)}</span>
      <span class="pill">${state.sources.length} × ${state.destinations.length}</span>
    </div>
    <p class="hint">${
      check.ok
        ? check.isBalanced
          ? "Total supply equals total demand. The problem can be solved without a dummy route."
          : "Totals differ. Balance the problem before generating an initial solution."
        : check.errors[0]
    }</p>
  `;
}

function renderMessage() {
  const live = document.querySelector("#sr-live");
  if (!state.message) {
    messageRoot.hidden = true;
    messageRoot.textContent = "";
    messageRoot.removeAttribute("role");
    if (live) live.textContent = "";
    return;
  }
  messageRoot.hidden = false;
  messageRoot.dataset.tone = state.messageTone === "error" ? "error" : state.messageTone === "warn" ? "warn" : "info";
  messageRoot.setAttribute("role", state.messageTone === "error" ? "alert" : "status");
  messageRoot.innerHTML = `<p>${escapeHtml(state.message)}</p>`;
  if (live) live.textContent = state.message;
}

function drawTableau() {
  renderTableau(tableauRoot, state, {
    canRemove: {
      sources: state.sources.length > MIN_DIM,
      destinations: state.destinations.length > MIN_DIM,
    },
  });
}

function renderChrome() {
  renderLive();
  renderMessage();
  renderResults(resultsRoot, state);
  document.querySelector("#optimize").checked = state.optimize;
  document.querySelectorAll("input[name='method']").forEach((input) => {
    input.checked = input.value === state.method;
  });
}

bindTableau(tableauRoot, {
  onEdit: editFromInput,
  onAction(action, index) {
    if (action === "remove-source") removeSource(index);
    if (action === "remove-dest") removeDestination(index);
  },
});

document.querySelector("#add-source").addEventListener("click", addSource);
document.querySelector("#add-destination").addEventListener("click", addDestination);

document.querySelector("#preset").addEventListener("change", (event) => {
  if (event.target.value) {
    loadPreset(event.target.value);
    drawTableau();
  }
});

document.querySelector("#optimize").addEventListener("change", (event) => {
  patch({ optimize: event.target.checked });
});

form.addEventListener("change", (event) => {
  if (event.target.name === "method") patch({ method: event.target.value });
});

document.querySelector("#validate-btn").addEventListener("click", () => {
  run(async (problem) => {
    const payload = await validateProblem(problem);
    patch({ validation: payload.data });
    const data = payload.data;
    showMessage(
      data.is_balanced
        ? `Valid and balanced. Supply ${formatNumber(data.total_supply)} equals demand ${formatNumber(data.total_demand)}.`
        : `Valid but unbalanced. Supply ${formatNumber(data.total_supply)}, demand ${formatNumber(data.total_demand)}.`,
      data.is_balanced ? "info" : "warn",
    );
  });
});

document.querySelector("#balance-btn").addEventListener("click", () => {
  run(async (problem) => {
    const payload = await balanceProblem(problem);
    const data = payload.data;
    if (nearlyEqual(problem.supply.reduce((a, b) => a + b, 0), data.total_supply) &&
        problem.costs.length === data.costs.length &&
        problem.costs[0].length === data.costs[0].length) {
      patch({ validation: data });
      showMessage("The problem was already balanced. No dummy source or destination was added.", "info");
      return;
    }
    applyBalancedProblem(data);
    const dummy = data.supply.length > problem.supply.length
      ? "A dummy source with zero costs was added to cover unmet demand."
      : "A dummy destination with zero costs was added to absorb surplus supply.";
    showMessage(`${payload.message} ${dummy}`, "info");
  });
});

document.querySelector("#solve-btn").addEventListener("click", () => {
  run(async (problem) => {
    const payload = await solveInitial(state.method, problem, state.optimize);
    patch({
      result: payload.data,
      resultsTab: "overview",
      stepIndex: 0,
      optStepIndex: 0,
      directOptimization: null,
    });
    const opt = payload.data.optimization;
    if (opt?.status === "unavailable") {
      showMessage(opt.message, "warn");
    } else if (opt?.status === "completed") {
      showMessage("Initial solution generated and Stepping Stone completed. Compare the two costs in Results.", "info");
    } else {
      showMessage("Initial feasible solution generated. This is not claimed as optimal.", "info");
    }
    document.querySelector("#results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

document.querySelector("#stepping-btn").addEventListener("click", () => {
  if (!state.result?.initial_solution?.allocations) {
    showMessage("Generate an initial solution first, then run Stepping Stone on those allocations.", "error");
    return;
  }
  run(async (problem) => {
    const allocations = state.result.initial_solution.allocations;
    const payload = await solveSteppingStone(problem, allocations);
    const initialCost = state.result.initial_solution.total_cost;
    const optimalCost = payload.data.total_cost;
    patch({
      result: {
        initial_solution: state.result.initial_solution,
        optimization: {
          requested: true,
          status: "completed",
          initial_cost: initialCost,
          optimal_cost: optimalCost,
          cost_saving: initialCost - optimalCost,
          optimal_solution: payload.data,
        },
      },
      resultsTab: "optimize",
      optStepIndex: 0,
    });
    showMessage(payload.message, "info");
  });
});

resultsRoot.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-tab]");
  if (tab) {
    patch({ resultsTab: tab.dataset.tab });
    return;
  }
  const player = event.target.closest("[data-player]");
  if (!player) return;
  const dir = Number(player.dataset.dir);
  if (player.dataset.player === "initial") {
    const max = (state.result.initial_solution.steps || []).length - 1;
    patch({ stepIndex: Math.min(max, Math.max(0, state.stepIndex + dir)) });
  } else {
    const max = (state.result.optimization?.optimal_solution?.steps || []).length - 1;
    patch({ optStepIndex: Math.min(max, Math.max(0, state.optStepIndex + dir)) });
  }
});

subscribe(renderChrome);
watchHealth(document.querySelector("#health"));

const presetSelect = document.querySelector("#preset");
Object.entries(PRESETS).forEach(([key, value]) => {
  const option = document.createElement("option");
  option.value = key;
  option.textContent = value.label;
  presetSelect.append(option);
});
presetSelect.value = "classic";

const methodRoot = document.querySelector("#methods");
methodRoot.innerHTML = METHODS.map(
  (method, index) => `<label class="method-option">
    <input type="radio" name="method" value="${method.id}" ${index === 1 ? "checked" : ""}>
    <span><strong>${method.name}</strong><span>${method.summary}</span></span>
  </label>`,
).join("");

drawTableau();
renderChrome();
