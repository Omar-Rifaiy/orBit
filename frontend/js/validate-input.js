import { MAX_DIM, MIN_DIM } from "./config.js";
import { nearlyEqual, parseNonNegative, sum } from "./utils.js";

export function inspectModel(state) {
  const errors = [];
  const invalid = { costs: {}, supply: {}, demand: {} };
  const m = state.sources.length;
  const n = state.destinations.length;

  if (m < MIN_DIM || n < MIN_DIM) {
    errors.push("At least one source and one destination are required.");
  }
  if (m > MAX_DIM || n > MAX_DIM) {
    errors.push(`Keep the tableau at ${MAX_DIM}×${MAX_DIM} or smaller.`);
  }

  state.sources.forEach((source, i) => {
    const parsed = parseNonNegative(source.supply);
    if (!parsed.ok) {
      invalid.supply[i] = parsed.message;
      errors.push(`${source.name || `Source ${i + 1}`}: ${parsed.message}`);
    }
  });

  state.destinations.forEach((dest, j) => {
    const parsed = parseNonNegative(dest.demand);
    if (!parsed.ok) {
      invalid.demand[j] = parsed.message;
      errors.push(`${dest.name || `Destination ${j + 1}`}: ${parsed.message}`);
    }
  });

  state.costs.forEach((row, i) => {
    row.forEach((cell, j) => {
      const parsed = parseNonNegative(cell);
      if (!parsed.ok) {
        invalid.costs[`${i}:${j}`] = parsed.message;
        errors.push(
          `Cost ${state.sources[i]?.name || i + 1} → ${state.destinations[j]?.name || j + 1}: ${parsed.message}`,
        );
      }
    });
  });

  const uniqueErrors = [...new Set(errors)];
  const supplyTotal = sum(state.sources.map((item) => Number(item.supply) || 0));
  const demandTotal = sum(state.destinations.map((item) => Number(item.demand) || 0));

  return {
    ok: uniqueErrors.length === 0,
    errors: uniqueErrors,
    invalid,
    supplyTotal,
    demandTotal,
    isBalanced: uniqueErrors.length === 0 && nearlyEqual(supplyTotal, demandTotal),
  };
}
