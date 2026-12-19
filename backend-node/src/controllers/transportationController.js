
import { callPythonEngine } from "../services/pythonService.js";

const forwardRequest = (endpoint) => {
  return async (req, res, next) => {
    try {
      const result = await callPythonEngine(endpoint, req.body);

      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
};

// Validate transportation problem.
export const validateProblem = forwardRequest(
  "/api/v1/transportation/validate",
);

// Balance transportation problem.
export const balanceProblem = forwardRequest(
  "/api/v1/transportation/balance",
);

// Generate North-West initial solution.
export const solveNorthWest = forwardRequest(
  "/api/v1/transportation/solve/north-west",
);

// Generate Minimum Cost initial solution.
export const solveMinimumCost = forwardRequest(
  "/api/v1/transportation/solve/minimum-cost",
);

// Generate Vogel initial solution.
export const solveVogel = forwardRequest(
  "/api/v1/transportation/solve/vogel",
);

// Generate initial solution using selected method.
// Optionally run Stepping Stone optimization.
export const solveInitial = forwardRequest(
  "/api/v1/transportation/solve/initial",
);

// Run Stepping Stone directly using supplied allocations.
export const solveSteppingStone = forwardRequest(
  "/api/v1/transportation/solve/stepping-stone",
);
