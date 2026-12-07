import type {Config} from 'jest';

// Options: https://jestjs.io/docs/configuration
const config: Config = {
  preset: "ts-jest/presets/default-esm",
  clearMocks: true,
};

export default config;
