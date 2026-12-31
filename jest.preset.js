// Nx's default transform runs ts-jest against a tsconfig.spec.json that none of
// the packages using this preset has; each of their configs declares its own.
const { transform: _nxTransform, ...nxPreset } =
  require('@nx/jest/preset').default;

module.exports = {
  ...nxPreset,
  // Override the new testEnvironmentOptions added in @nx/jest 22.3.3
  // which breaks Lingui's module resolution
  testEnvironmentOptions: {},
};
