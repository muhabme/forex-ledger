import { createDefaultEsmPreset } from "ts-jest";

/** @type {import("jest").Config} */
export default {
  ...createDefaultEsmPreset(),
  testEnvironment: "node",
  // Nest loads this polyfill at startup; unit tests of decorated classes need it too.
  setupFiles: ["reflect-metadata"],
  // Source files import "./x.js" and "@/x.js" (ESM needs the extension); point Jest at the .ts file.
  moduleNameMapper: {
    "^@/(.*)\\.js$": "<rootDir>/src/$1",
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
};
