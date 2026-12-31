// Nx's ts-jest transform needs a tsconfig.spec.json these packages don't have.
const { transform: _nxTransform, ...nxPreset } =
  require('@nx/jest/preset').default;

module.exports = {
  ...nxPreset,
  // Override the new testEnvironmentOptions added in @nx/jest 22.3.3
  // which breaks Lingui's module resolution
  testEnvironmentOptions: {},
};
