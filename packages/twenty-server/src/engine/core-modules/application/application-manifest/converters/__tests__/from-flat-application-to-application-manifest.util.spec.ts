import {
  type FlatApplicationHeader,
  fromFlatApplicationToApplicationManifest,
} from 'src/engine/core-modules/application/application-manifest/converters/from-flat-application-to-application-manifest.util';

const ROLE_UID = 'role-universal-identifier';

const buildFlatApplication = (
  overrides: Partial<FlatApplicationHeader>,
): FlatApplicationHeader => ({
  universalIdentifier: 'application-universal-identifier',
  name: 'Ticketing',
  description: 'Tickets for support',
  logo: null,
  billing: {},
  grantedCapabilities: [],
  grantedIframeMediaPermissions: [],
  allowedOutboundHosts: null,
  logicFunctionExternalDependencies: null,
  packageJsonChecksum: 'package-json-checksum',
  yarnLockChecksum: 'yarn-lock-checksum',
  ...overrides,
});

describe('fromFlatApplicationToApplicationManifest', () => {
  it('should map the application header', () => {
    expect(
      fromFlatApplicationToApplicationManifest({
        flatApplication: buildFlatApplication({}),
        defaultRoleUniversalIdentifier: ROLE_UID,
      }),
    ).toEqual({
      universalIdentifier: 'application-universal-identifier',
      displayName: 'Ticketing',
      description: 'Tickets for support',
      defaultRoleUniversalIdentifier: ROLE_UID,
      packageJsonChecksum: 'package-json-checksum',
      yarnLockChecksum: 'yarn-lock-checksum',
    });
  });

  it('should emit the logo and a non-empty billing declaration', () => {
    const billing = { recurringCharges: [] };

    expect(
      fromFlatApplicationToApplicationManifest({
        flatApplication: buildFlatApplication({
          logo: 'https://example.com/logo.png',
          billing: billing as FlatApplicationHeader['billing'],
        }),
        defaultRoleUniversalIdentifier: ROLE_UID,
      }),
    ).toMatchObject({ logo: 'https://example.com/logo.png', billing });
  });

  it('should emit declared application capabilities', () => {
    expect(
      fromFlatApplicationToApplicationManifest({
        flatApplication: buildFlatApplication({
          grantedCapabilities: ['microphone', 'camera'],
        }),
        defaultRoleUniversalIdentifier: ROLE_UID,
      }),
    ).toMatchObject({ requestedCapabilities: ['microphone', 'camera'] });
  });

  it('should emit granted iframe media permissions', () => {
    const iframeMediaPermissions = [
      { origin: 'https://phone.example.com', microphone: true, camera: false },
    ];

    expect(
      fromFlatApplicationToApplicationManifest({
        flatApplication: buildFlatApplication({
          grantedIframeMediaPermissions: iframeMediaPermissions,
        }),
        defaultRoleUniversalIdentifier: ROLE_UID,
      }),
    ).toMatchObject({
      requestedIframeMediaPermissions: iframeMediaPermissions,
    });
  });

  it('should default a missing description to an empty string', () => {
    expect(
      fromFlatApplicationToApplicationManifest({
        flatApplication: buildFlatApplication({ description: null }),
        defaultRoleUniversalIdentifier: ROLE_UID,
      }).description,
    ).toBe('');
  });
  it('should emit the settings front component and uninstall logic function pointers', () => {
    expect(
      fromFlatApplicationToApplicationManifest({
        flatApplication: buildFlatApplication({}),
        defaultRoleUniversalIdentifier: ROLE_UID,
        settingsFrontComponentUniversalIdentifier:
          'settings-front-component-universal-identifier',
        uninstallLogicFunctionUniversalIdentifier:
          'uninstall-logic-function-universal-identifier',
      }),
    ).toMatchObject({
      settingsFrontComponent: {
        universalIdentifier: 'settings-front-component-universal-identifier',
      },
      uninstallLogicFunction: {
        universalIdentifier: 'uninstall-logic-function-universal-identifier',
      },
    });
  });

  it('should keep the allowed outbound hosts', () => {
    expect(
      fromFlatApplicationToApplicationManifest({
        flatApplication: buildFlatApplication({
          allowedOutboundHosts: ['us-west-2.recall.ai'],
        }),
        defaultRoleUniversalIdentifier: ROLE_UID,
      }).allowedOutboundHosts,
    ).toEqual(['us-west-2.recall.ai']);
  });
});
