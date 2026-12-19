import { Router } from "express";

import {
  validateProblem,
  balanceProblem,
  solveNorthWest,
  solveMinimumCost,
  solveVogel,
  solveInitial,
  solveSteppingStone,
} from "../controllers/transportationController.js";

const router = Router();

router.post("/validate", validateProblem);

router.post("/balance", balanceProblem);

router.post("/solve/north-west", solveNorthWest);

router.post("/solve/minimum-cost", solveMinimumCost);

router.post("/solve/vogel", solveVogel);

router.post("/solve/initial", solveInitial);

router.post("/solve/stepping-stone", solveSteppingStone);

export default router;
