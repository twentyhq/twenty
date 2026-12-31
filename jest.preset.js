const nxPreset = require('@nx/jest/preset').default;

module.exports = {
  ...nxPreset,
  // Without this, Jest merges Nx's ts-jest transform into each package's own.
  transform: {},
  // Override the new testEnvironmentOptions added in @nx/jest 22.3.3
  // which breaks Lingui's module resolution
  testEnvironmentOptions: {},
};

