import { describeInitialStep, describeOptimizationStep, methodIntro } from "./narrative.js";
import { cellKey, escapeHtml, formatNumber, methodLabel } from "./utils.js";

function sourceName(state, i) {
  return state.sources[i]?.name || `Source ${i + 1}`;
}

function destName(state, j) {
  return state.destinations[j]?.name || `Destination ${j + 1}`;
}

function allocationTable(state, allocations, costs, highlights = {}) {
  const selected = highlights.selected ? cellKey(highlights.selected.source, highlights.selected.destination) : null;
  const signs = new Map(
    (highlights.loop || []).map((item) => [cellKey(item.source, item.destination), item.sign]),
  );
  const basic = new Set(
    (highlights.basic || []).map((item) => cellKey(item.source, item.destination)),
  );
  const indices = new Map(
    (highlights.indices || []).map((item) => [cellKey(item.source, item.destination), item.improvement_index]),
  );

  const head = state.destinations
    .map((dest, j) => `<th scope="col">${escapeHtml(dest.name)}</th>`)
    .join("");

  const body = allocations
    .map((row, i) => {
      const cells = row
        .map((qty, j) => {
          const key = cellKey(i, j);
          const classes = ["result-cell"];
          if (basic.has(key) || qty > 0) classes.push("is-basic");
          if (selected === key) classes.push("is-selected");
          if (signs.get(key) === "+") classes.push("is-plus");
          if (signs.get(key) === "-") classes.push("is-minus");
          if (state.dummySourceIndex === i || state.dummyDestIndex === j) classes.push("is-dummy");
          const sign = signs.get(key);
          const delta = indices.has(key) ? `<div class="cost">Δ ${formatNumber(indices.get(key))}</div>` : "";
          return `<td class="${classes.join(" ")}">
            ${sign ? `<span class="sign">${sign}</span>` : ""}
            <span class="cost">c ${formatNumber(costs?.[i]?.[j])}</span>
            <div class="qty">${qty > 0 ? formatNumber(qty) : "·"}</div>
            ${delta}
          </td>`;
        })
        .join("");
      return `<tr><th scope="row">${escapeHtml(sourceName(state, i))}</th>${cells}<td>${formatNumber(state.sources[i]?.supply)}</td></tr>`;
    })
    .join("");

  const demand = state.destinations
    .map((dest) => `<td>${formatNumber(dest.demand)}</td>`)
    .join("");

  return `<div class="tableau-scroll"><table class="result-table">
    <caption class="visually-hidden">Allocation tableau</caption>
    <thead><tr><th>From \\ To</th>${head}<th>Supply</th></tr></thead>
    <tbody>${body}</tbody>
    <tfoot><tr><th>Demand</th>${demand}<td></td></tr></tfoot>
  </table></div>`;
}

function basicTable(state, variables) {
  if (!variables?.length) return "";
  const rows = variables
    .map(
      (item) => `<tr>
        <td>${escapeHtml(sourceName(state, item.source))}</td>
        <td>${escapeHtml(destName(state, item.destination))}</td>
        <td>${formatNumber(item.quantity)}</td>
      </tr>`,
    )
    .join("");
  return `<table class="result-table">
    <thead><tr><th>Source</th><th>Destination</th><th>Quantity</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function renderFlow(state, allocations) {
  const width = 640;
  const height = Math.max(220, Math.max(state.sources.length, state.destinations.length) * 56 + 40);
  const leftX = 40;
  const rightX = 600;
  const sourceY = (i) => ((i + 1) * height) / (state.sources.length + 1);
  const destY = (j) => ((j + 1) * height) / (state.destinations.length + 1);
  const maxQty = Math.max(1, ...allocations.flat());

  const links = [];
  allocations.forEach((row, i) => {
    row.forEach((qty, j) => {
      if (!(qty > 0)) return;
      const y1 = sourceY(i);
      const y2 = destY(j);
      const stroke = 1.4 + (qty / maxQty) * 10;
      links.push(
        `<path d="M ${leftX + 70} ${y1} C 280 ${y1}, 360 ${y2}, ${rightX - 70} ${y2}" fill="none" stroke="#1f6f6a" stroke-opacity="0.45" stroke-width="${stroke}"></path>`,
      );
    });
  });

  const sources = state.sources
    .map(
      (item, i) =>
        `<circle cx="${leftX}" cy="${sourceY(i)}" r="7" fill="#12181c"></circle>
         <text x="${leftX + 14}" y="${sourceY(i) + 4}" font-size="12" font-family="IBM Plex Sans, sans-serif">${escapeHtml(item.name)}</text>`,
    )
    .join("");

  const dests = state.destinations
    .map(
      (item, j) =>
        `<circle cx="${rightX}" cy="${destY(j)}" r="7" fill="#c45c26"></circle>
         <text x="${rightX - 14}" y="${destY(j) + 4}" font-size="12" text-anchor="end" font-family="IBM Plex Sans, sans-serif">${escapeHtml(item.name)}</text>`,
    )
    .join("");

  return `<div class="flow-wrap"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Shipment flows from sources on the left to destinations on the right. Line thickness follows allocated quantity.">${links.join("")}${sources}${dests}</svg></div>`;
}

function stepPlayer(idPrefix, index, total) {
  return `<div class="player">
    <button class="btn btn-secondary" type="button" data-player="${idPrefix}" data-dir="-1" ${index <= 0 ? "disabled" : ""}>Previous step</button>
    <p>Step ${Math.min(index + 1, total)} of ${total}</p>
    <button class="btn btn-secondary" type="button" data-player="${idPrefix}" data-dir="1" ${index >= total - 1 ? "disabled" : ""}>Next step</button>
  </div>`;
}

function vogelPenalties(step, state) {
  if (!step.row_penalties) return "";
  const rows = step.row_penalties
    .map((item) => {
      const selected = step.selected_line?.type === "row" && step.selected_line?.index === item.source;
      return `<span class="penalty-chip${selected ? " is-selected" : ""}">${escapeHtml(sourceName(state, item.source))} penalty ${formatNumber(item.penalty)}</span>`;
    })
    .join("");
  const cols = step.column_penalties
    .map((item) => {
      const selected = step.selected_line?.type === "column" && step.selected_line?.index === item.destination;
      return `<span class="penalty-chip${selected ? " is-selected" : ""}">${escapeHtml(destName(state, item.destination))} penalty ${formatNumber(item.penalty)}</span>`;
    })
    .join("");
  return `<p>${rows} ${cols}</p>`;
}

function remainingLine(label, values, names) {
  const chips = values
    .map((value, index) => `<span class="penalty-chip">${escapeHtml(names[index]?.name || index + 1)} ${formatNumber(value)}</span>`)
    .join("");
  return `<p><strong>${label}</strong> ${chips}</p>`;
}

function optimizationBlock(state, optimization) {
  if (!optimization || optimization.status === "not_requested") {
    return `<div class="banner" data-tone="info"><p>Optimization was not requested. The plan below is an initial feasible solution, not a claimed optimum.</p></div>`;
  }
  if (optimization.status === "unavailable") {
    return `<div class="banner" data-tone="warn"><p>${escapeHtml(optimization.message)}</p></div>`;
  }
  if (optimization.status !== "completed") {
    return `<div class="banner" data-tone="warn"><p>${escapeHtml(optimization.message || "Optimization did not complete.")}</p></div>`;
  }

  const optimal = optimization.optimal_solution;
  const steps = optimal.steps || [];
  const step = steps[state.optStepIndex] || steps[0];

  return `
    <div class="metric-grid">
      <div class="metric"><span>Initial cost</span><strong>${formatNumber(optimization.initial_cost)}</strong></div>
      <div class="metric"><span>Optimal cost</span><strong>${formatNumber(optimization.optimal_cost)}</strong></div>
      <div class="metric"><span>Cost saving</span><strong>${formatNumber(optimization.cost_saving)}</strong></div>
      <div class="metric"><span>Iterations</span><strong>${formatNumber(optimal.iterations)}</strong></div>
    </div>
    <p>Stepping Stone finished with a solution the engine marks as optimal. Dummy routes still have zero unit cost and do not change the real shipping bill.</p>
    ${allocationTable(state, optimal.allocations, state.costs)}
    ${steps.length ? stepPlayer("opt", state.optStepIndex, steps.length) : "<p>The initial plan was already optimal, so no improving loop was required.</p>"}
    ${
      step
        ? `<article class="narrative">
            <p class="kicker">Stepping Stone iteration</p>
            <p>${escapeHtml(describeOptimizationStep(step, state.sources, state.destinations))}</p>
            <p>Potentials u = [${step.u.map((v) => formatNumber(v)).join(", ")}], v = [${step.v.map((v) => formatNumber(v)).join(", ")}]. Empty cells show Δ = c<sub>ij</sub> − (u<sub>i</sub> + v<sub>j</sub>). Negative Δ values can reduce cost.</p>
          </article>
          ${allocationTable(state, step.allocations_after, state.costs, {
            selected: step.selected_cell,
            loop: step.closed_loop,
            indices: step.improvement_indices,
          })}
          <h3>Closed loop</h3>
          <table class="result-table">
            <thead><tr><th>Sign</th><th>Cell</th><th>Allocation at evaluation</th></tr></thead>
            <tbody>
              ${step.closed_loop
                .map(
                  (item) => `<tr>
                    <td>${item.sign}</td>
                    <td>${escapeHtml(sourceName(state, item.source))} → ${escapeHtml(destName(state, item.destination))}</td>
                    <td>${formatNumber(item.allocation)}</td>
                  </tr>`,
                )
                .join("")}
            </tbody>
          </table>
          <p>θ = ${formatNumber(step.theta)}. Plus cells gain θ; minus cells lose θ. Total cost after this iteration: ${formatNumber(step.total_cost_after)}.</p>`
        : ""
    }
  `;
}

function overview(state) {
  const initial = state.result.initial_solution;
  const optimization = state.result.optimization;
  const showOptimal =
    optimization?.status === "completed" ? optimization.optimal_solution.allocations : initial.allocations;

  return `
    <div class="metric-grid">
      <div class="metric"><span>Method</span><strong>${escapeHtml(methodLabel(initial.method))}</strong></div>
      <div class="metric"><span>Initial cost</span><strong>${formatNumber(initial.total_cost)}</strong></div>
      <div class="metric"><span>Basic variables</span><strong>${formatNumber(initial.number_of_basic_variables)} / ${formatNumber(initial.expected_basic_variables)}</strong></div>
      <div class="metric"><span>Degenerate</span><strong>${initial.is_degenerate ? "Yes" : "No"}</strong></div>
    </div>
    <p>${escapeHtml(methodIntro(initial.method))}</p>
    ${
      initial.is_degenerate
        ? `<div class="banner" data-tone="warn"><p>This initial solution is degenerate: it has fewer than m + n − 1 basic variables. Stepping Stone in this engine requires a non-degenerate basis.</p></div>`
        : ""
    }
    <div class="compare">
      <section>
        <h3>Initial feasible allocation</h3>
        ${allocationTable(state, initial.allocations, state.costs, { basic: initial.basic_variables })}
      </section>
      <section>
        <h3>${optimization?.status === "completed" ? "Optimized allocation" : "Current plan"}</h3>
        ${allocationTable(state, showOptimal, state.costs)}
      </section>
    </div>
    <h3>Shipment map</h3>
    ${renderFlow(state, showOptimal)}
    ${state.originalBeforeBalance ? `<p class="hint">A dummy source or destination may appear if the original problem was unbalanced. Dummy unit costs are zero.</p>` : ""}
  `;
}

function initialSteps(state) {
  const initial = state.result.initial_solution;
  const steps = initial.steps || [];
  const step = steps[state.stepIndex] || steps[0];
  if (!step) return "<p>The engine did not return construction steps.</p>";

  const selected = step.selected_cell || { source: step.source, destination: step.destination };

  return `
    ${stepPlayer("initial", state.stepIndex, steps.length)}
    <article class="narrative">
      <p class="kicker">${escapeHtml(methodLabel(initial.method))}</p>
      <p>${escapeHtml(describeInitialStep(initial.method, step, state.sources, state.destinations))}</p>
    </article>
    ${vogelPenalties(step, state)}
    ${remainingLine("Remaining supply", step.remaining_supply, state.sources)}
    ${remainingLine("Remaining demand", step.remaining_demand, state.destinations)}
    ${allocationTable(state, buildPartialAllocation(initial.steps, state.stepIndex, state.sources.length, state.destinations.length), state.costs, { selected })}
  `;
}

function buildPartialAllocation(steps, index, m, n) {
  const grid = Array.from({ length: m }, () => Array(n).fill(0));
  steps.slice(0, index + 1).forEach((step) => {
    const i = step.source ?? step.selected_cell?.source;
    const j = step.destination ?? step.selected_cell?.destination;
    if (i == null || j == null) return;
    grid[i][j] += Number(step.allocated_quantity || 0);
  });
  return grid;
}

export function renderResults(root, state) {
  if (!state.result) {
    root.hidden = true;
    root.innerHTML = "";
    return;
  }

  root.hidden = false;
  const tab = state.resultsTab;
  const initial = state.result.initial_solution;

  const panels = {
    overview: overview(state),
    allocation: `<h3>Basic variables</h3>${basicTable(state, initial.basic_variables)}<h3>Allocation matrix</h3>${allocationTable(state, initial.allocations, state.costs, { basic: initial.basic_variables })}`,
    steps: initialSteps(state),
    optimize: optimizationBlock(state, state.result.optimization),
  };

  root.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <p class="kicker">Results</p>
          <h2>Solution laboratory</h2>
        </div>
      </div>
      <div class="tabs" role="tablist" aria-label="Solution views">
        <button type="button" role="tab" data-tab="overview" aria-selected="${tab === "overview"}">Overview</button>
        <button type="button" role="tab" data-tab="allocation" aria-selected="${tab === "allocation"}">Allocations</button>
        <button type="button" role="tab" data-tab="steps" aria-selected="${tab === "steps"}">Initial steps</button>
        <button type="button" role="tab" data-tab="optimize" aria-selected="${tab === "optimize"}">Stepping Stone</button>
      </div>
      <div role="tabpanel">${panels[tab]}</div>
    </div>
  `;
}
