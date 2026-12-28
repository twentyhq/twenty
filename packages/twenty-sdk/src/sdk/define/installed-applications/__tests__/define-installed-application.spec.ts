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

  it.each(['1.2.0-beta.1', '1.2.0+build.5', 'auto-upgrade'])(
    'should accept the version "%s"',
    (version) => {
      const result = defineInstalledApplication({
        ...INSTALLED_APPLICATION_CONFIG,
        version,
      });

      expect(result.success).toBe(true);
    },
  );

  it.each(['  ', '^1.2.0', '1.2', '1.x.0', 'latest', 'Auto-Upgrade'])(
    'should refuse the version "%s"',
    (version) => {
      const result = defineInstalledApplication({
        ...INSTALLED_APPLICATION_CONFIG,
        version,
      });

      expect(result.success).toBe(false);
      expect(result.errors).toEqual([
        'InstalledApplication version must be an exact version, such as "1.2.0", or "auto-upgrade"',
      ]);
    },
  );
});
