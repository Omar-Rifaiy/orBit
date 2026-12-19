import { inspectModel } from "./validate-input.js";
import { escapeHtml, formatNumber } from "./utils.js";

function nameInput(kind, index, value) {
  return `<input data-kind="name" data-${kind}="${index}" value="${escapeHtml(value)}" aria-label="${kind} ${index + 1} name">`;
}

function numberInput(kind, index, value, invalid) {
  const raw = value === null || value === undefined ? "" : value;
  return `<input data-kind="${kind}" data-index="${index}" inputmode="decimal" value="${escapeHtml(raw)}" aria-invalid="${invalid ? "true" : "false"}" aria-label="${kind} ${index + 1}">`;
}

export function renderTableau(root, state, { canRemove }) {
  const check = inspectModel(state);
  const { sources, destinations, costs } = state;

  const destHeaders = destinations
    .map((dest, j) => {
      const dummy = state.dummyDestIndex === j ? " dummy-col" : "";
      return `<th class="${dummy}">
        <div class="label-cell">
          ${nameInput("dest", j, dest.name)}
          <span class="visually-hidden">Demand later in the last row</span>
        </div>
      </th>`;
    })
    .join("");

  const body = sources
    .map((source, i) => {
      const dummyRow = state.dummySourceIndex === i ? " dummy-row" : "";
      const cells = destinations
        .map((dest, j) => {
          const dummyCol = state.dummyDestIndex === j ? " dummy-col" : "";
          const invalid = Boolean(check.invalid.costs[`${i}:${j}`]);
          return `<td class="cell-cost${dummyCol}">
            <input data-kind="cost" data-row="${i}" data-col="${j}" inputmode="decimal" value="${escapeHtml(costs[i][j])}" aria-invalid="${invalid ? "true" : "false"}" aria-label="Unit cost from ${escapeHtml(source.name)} to ${escapeHtml(dest.name)}">
          </td>`;
        })
        .join("");

      return `<tr class="${dummyRow}">
        <th scope="row">
          <div class="label-cell">
            ${nameInput("source", i, source.name)}
            <button class="icon-btn" type="button" data-action="remove-source" data-index="${i}" ${canRemove.sources ? "" : "disabled"} aria-label="Remove ${escapeHtml(source.name)}">−</button>
          </div>
        </th>
        ${cells}
        <td class="supply-col">${numberInput("supply", i, source.supply, Boolean(check.invalid.supply[i]))}</td>
      </tr>`;
    })
    .join("");

  const demandCells = destinations
    .map((dest, j) => {
      const dummyCol = state.dummyDestIndex === j ? " dummy-col" : "";
      return `<td class="${dummyCol}">
        ${numberInput("demand", j, dest.demand, Boolean(check.invalid.demand[j]))}
        <button class="icon-btn" type="button" data-action="remove-dest" data-index="${j}" ${canRemove.destinations ? "" : "disabled"} aria-label="Remove ${escapeHtml(dest.name)}">−</button>
      </td>`;
    })
    .join("");

  root.innerHTML = `
    <div class="tableau-scroll">
      <table class="tableau">
        <caption class="visually-hidden">Transportation cost tableau. Rows are sources, columns are destinations, and the last column and row hold supply and demand.</caption>
        <thead>
          <tr>
            <th class="corner" scope="col">Source \\ Destination</th>
            ${destHeaders}
            <th scope="col">Supply</th>
          </tr>
        </thead>
        <tbody>
          ${body}
        </tbody>
        <tfoot>
          <tr class="demand-row">
            <th scope="row">Demand</th>
            ${demandCells}
            <td class="totals-row">${formatNumber(check.supplyTotal)} / ${formatNumber(check.demandTotal)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
    <p class="hint">Each interior cell is a unit transportation cost. Dummy rows or columns added by balancing are highlighted.</p>
  `;
}

export function bindTableau(root, handlers) {
  root.addEventListener("input", (event) => {
    const input = event.target.closest("input");
    if (!input) return;
    handlers.onEdit(input);
  });

  root.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    handlers.onAction(button.dataset.action, Number(button.dataset.index));
  });
}
