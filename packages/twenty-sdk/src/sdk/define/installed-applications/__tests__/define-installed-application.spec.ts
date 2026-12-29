import { defineInstalledApplication } from '@/sdk/define/installed-applications/define-installed-application';

const INSTALLED_APPLICATION_CONFIG = {
  universalIdentifier: '3d1f6a2e-8b4c-4e7a-9c2d-5f6a7b8c9d0e',
  name: 'Last contact',
  version: '1.2.0',
};

describe('defineInstalledApplication', () => {
  it('should accept an application at a version', () => {
    const result = defineInstalledApplication(INSTALLED_APPLICATION_CONFIG);

    expect(result.success).toBe(true);
    expect(result.config).toEqual(INSTALLED_APPLICATION_CONFIG);
  });

  it('should accept an application without a version', () => {
    const result = defineInstalledApplication({
      universalIdentifier: INSTALLED_APPLICATION_CONFIG.universalIdentifier,
    });

    expect(result.success).toBe(true);
  });

  it('should refuse an identifier that is not a UUID', () => {
    const result = defineInstalledApplication({
      ...INSTALLED_APPLICATION_CONFIG,
      universalIdentifier: 'last-contact',
    });

    expect(result.success).toBe(false);
    expect(result.errors).toEqual([
      'InstalledApplication must have a UUID universalIdentifier',
    ]);
  });

  it('should refuse a blank version', () => {
    const result = defineInstalledApplication({
      ...INSTALLED_APPLICATION_CONFIG,
      version: '  ',
    });

    expect(result.success).toBe(false);
    expect(result.errors).toEqual([
      'InstalledApplication version must not be empty',
    ]);
  });
});
