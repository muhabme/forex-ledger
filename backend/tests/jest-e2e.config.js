import baseConfig from "../jest.config.js";

/** @type {import("jest").Config} */
export default {
  ...baseConfig,
  testRegex: "\\.e2e-spec\\.ts$",
  // This config's rootDir is tests/, so "@/" has to point one level up.
  moduleNameMapper: {
    ...baseConfig.moduleNameMapper,
    "^@/(.*)\\.js$": "<rootDir>/../src/$1",
  },
  globalSetup: "<rootDir>/setup/global-setup.ts",
  globalTeardown: "<rootDir>/setup/global-teardown.ts",
};
