export const API_BASE = "http://127.0.0.1:3000";

export const ENDPOINTS = {
  health: "/api/v1/health",
  validate: "/api/v1/transportation/validate",
  balance: "/api/v1/transportation/balance",
  northWest: "/api/v1/transportation/solve/north-west",
  minimumCost: "/api/v1/transportation/solve/minimum-cost",
  vogel: "/api/v1/transportation/solve/vogel",
  initial: "/api/v1/transportation/solve/initial",
  steppingStone: "/api/v1/transportation/solve/stepping-stone",
};

export const METHODS = [
  {
    id: "north_west",
    name: "North-West Corner",
    summary: "Allocates from the top-left cell, then moves down or right as supply or demand is exhausted.",
  },
  {
    id: "minimum_cost",
    name: "Minimum Cost",
    summary: "Always occupies the cheapest remaining route, which usually yields a stronger starting plan.",
  },
  {
    id: "vogel",
    name: "Vogel's Approximation",
    summary: "Uses row and column penalties to avoid expensive leftover routes.",
  },
];

export const PRESETS = {
  classic: {
    label: "Classic 3×3 (balanced)",
    sources: [
      { name: "Plant A", supply: 150 },
      { name: "Plant B", supply: 175 },
      { name: "Plant C", supply: 275 },
    ],
    destinations: [
      { name: "Warehouse X", demand: 200 },
      { name: "Warehouse Y", demand: 100 },
      { name: "Warehouse Z", demand: 300 },
    ],
    costs: [
      [6, 8, 10],
      [7, 11, 11],
      [4, 5, 12],
    ],
  },
  unbalanced: {
    label: "Unbalanced demand surplus",
    sources: [
      { name: "Depot North", supply: 120 },
      { name: "Depot South", supply: 80 },
    ],
    destinations: [
      { name: "City 1", demand: 90 },
      { name: "City 2", demand: 80 },
      { name: "City 3", demand: 70 },
    ],
    costs: [
      [10, 12, 9],
      [8, 7, 14],
    ],
  },
  degenerate: {
    label: "Degeneracy-prone 3×3",
    sources: [
      { name: "Source 1", supply: 30 },
      { name: "Source 2", supply: 50 },
      { name: "Source 3", supply: 20 },
    ],
    destinations: [
      { name: "Sink 1", demand: 20 },
      { name: "Sink 2", demand: 40 },
      { name: "Sink 3", demand: 40 },
    ],
    costs: [
      [2, 3, 4],
      [3, 2, 1],
      [4, 1, 5],
    ],
  },
};

export const MAX_DIM = 10;
export const MIN_DIM = 1;
