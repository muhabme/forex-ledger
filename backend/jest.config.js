import { createDefaultEsmPreset } from "ts-jest";

/** @type {import("jest").Config} */
export default {
  ...createDefaultEsmPreset(),
  testEnvironment: "node",
  // Decorated classes need it, Nest loads it at startup
  setupFiles: ["reflect-metadata"],
  moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1" },
};
