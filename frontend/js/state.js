import { PRESETS } from "./config.js";
import { clone, createId } from "./utils.js";

function fromPreset(key) {
  const preset = PRESETS[key];
  return {
    sources: preset.sources.map((item) => ({
      id: createId("src"),
      name: item.name,
      supply: item.supply,
    })),
    destinations: preset.destinations.map((item) => ({
      id: createId("dst"),
      name: item.name,
      demand: item.demand,
    })),
    costs: clone(preset.costs),
  };
}

const listeners = new Set();

export const state = {
  health: "unknown",
  busy: false,
  message: "",
  messageTone: "info",
  method: "minimum_cost",
  optimize: true,
  ...fromPreset("classic"),
  dummySourceIndex: null,
  dummyDestIndex: null,
  originalBeforeBalance: null,
  validation: null,
  result: null,
  directOptimization: null,
  resultsTab: "overview",
  stepIndex: 0,
  optStepIndex: 0,
};

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emit() {
  listeners.forEach((listener) => listener(state));
}

export function patch(partial) {
  Object.assign(state, partial);
  emit();
}

export function loadPreset(key) {
  patch({
    ...fromPreset(key),
    dummySourceIndex: null,
    dummyDestIndex: null,
    originalBeforeBalance: null,
    validation: null,
    result: null,
    directOptimization: null,
    stepIndex: 0,
    optStepIndex: 0,
    message: `Loaded ${PRESETS[key].label}.`,
    messageTone: "info",
  });
}

export function currentProblem() {
  return {
    costs: state.costs.map((row) => row.map((value) => Number(value))),
    supply: state.sources.map((item) => Number(item.supply)),
    demand: state.destinations.map((item) => Number(item.demand)),
  };
}
