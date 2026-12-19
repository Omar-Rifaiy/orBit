import { formatNumber, methodLabel } from "./utils.js";

export function describeInitialStep(method, step, sources, destinations) {
  const source = sources[step.source ?? step.selected_cell?.source];
  const dest = destinations[step.destination ?? step.selected_cell?.destination];
  const qty = formatNumber(step.allocated_quantity);
  const from = source?.name || `Source ${(step.source ?? step.selected_cell?.source) + 1}`;
  const to = dest?.name || `Destination ${(step.destination ?? step.selected_cell?.destination) + 1}`;

  if (method === "north_west") {
    return `Step ${step.step} occupies the current north-west cell ${from} → ${to} with ${qty} units, then advances when that supply or demand is exhausted.`;
  }

  if (method === "minimum_cost") {
    const cost = formatNumber(step.selected_cell?.unit_cost);
    return `Step ${step.step} selects the cheapest remaining route ${from} → ${to} (unit cost ${cost}) and ships ${qty} units.`;
  }

  if (method === "vogel") {
    const line = step.selected_line;
    const lineName =
      line?.type === "row"
        ? sources[line.index]?.name || `row ${line.index + 1}`
        : destinations[line.index]?.name || `column ${line.index + 1}`;
    return `Step ${step.step} takes the largest penalty on ${line?.type || "a line"} “${lineName}” (${formatNumber(line?.penalty)}), then allocates ${qty} units on the cheapest cell of that line: ${from} → ${to}.`;
  }

  return `Step ${step.step} allocates ${qty} units on ${from} → ${to}.`;
}

export function describeOptimizationStep(step, sources, destinations) {
  const cell = step.selected_cell;
  const from = sources[cell.source]?.name || `Source ${cell.source + 1}`;
  const to = destinations[cell.destination]?.name || `Destination ${cell.destination + 1}`;
  return `Iteration ${step.iteration} enters ${from} → ${to} because its improvement index is ${formatNumber(cell.improvement_index)}. θ = ${formatNumber(step.theta)} units move around the closed loop, and the transportation cost becomes ${formatNumber(step.total_cost_after)}.`;
}

export function methodIntro(method) {
  const name = methodLabel(method);
  if (method === "north_west") {
    return `${name} is a construction method, not an optimizer. It ignores costs and simply fills from the north-west corner until every supply and demand is met.`;
  }
  if (method === "minimum_cost") {
    return `${name} builds a feasible plan by always taking the cheapest unused route. The result is feasible, not necessarily optimal.`;
  }
  return `${name} uses opportunity-cost penalties so expensive leftover assignments are less likely. It still produces an initial feasible solution, not a proven optimum.`;
}
