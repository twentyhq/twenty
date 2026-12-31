// Nx's default transform runs ts-jest against a tsconfig.spec.json no package
// has; every config here declares its own transform instead.
const { transform: _nxTransform, ...nxPreset } =
  require('@nx/jest/preset').default;

module.exports = {
  ...nxPreset,
  // Override the new testEnvironmentOptions added in @nx/jest 22.3.3
  // which breaks Lingui's module resolution
  testEnvironmentOptions: {},
};
