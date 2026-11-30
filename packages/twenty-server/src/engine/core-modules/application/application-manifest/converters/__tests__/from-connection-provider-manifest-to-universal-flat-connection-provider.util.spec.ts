import { type ConnectionProviderManifest } from 'twenty-shared/application';

import { fromConnectionProviderManifestToUniversalFlatConnectionProvider } from 'src/engine/core-modules/application/application-manifest/converters/from-connection-provider-manifest-to-universal-flat-connection-provider.util';

const APP_UID = 'a8a8a8a8-a8a8-4a8a-a8a8-a8a8a8a8a8a8';
const PROVIDER_UID = '99fcd8e8-fbb1-4d2c-bc16-7c61ef3eaaaa';
const NOW = '2026-05-04T00:00:00.000Z';

const buildManifest = (
  overrides: Partial<ConnectionProviderManifest> = {},
): ConnectionProviderManifest =>
  ({
    universalIdentifier: PROVIDER_UID,
    name: 'linear',
    displayName: 'Linear',
    type: 'oauth',
    oauth: {
      authorizationEndpoint: 'https://linear.app/oauth/authorize',
      tokenEndpoint: 'https://api.linear.app/oauth/token',
      scopes: ['read', 'write'],
      clientIdVariable: 'LINEAR_CLIENT_ID',
      clientSecretVariable: 'LINEAR_CLIENT_SECRET',
    },
    ...overrides,
  }) as ConnectionProviderManifest;

describe('fromConnectionProviderManifestToUniversalFlatConnectionProvider', () => {
  it('moves OAuth manifest fields into the resolved oauthConfig blob with defaults filled', () => {
    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: buildManifest(),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result).toEqual({
      universalIdentifier: PROVIDER_UID,
      applicationUniversalIdentifier: APP_UID,
      name: 'linear',
      displayName: 'Linear',
      logo: null,
      type: 'oauth',
      scope: 'WORKSPACE',
      oauthConfig: {
        authorizationEndpoint: 'https://linear.app/oauth/authorize',
        tokenEndpoint: 'https://api.linear.app/oauth/token',
        revokeEndpoint: null,
        scopes: ['read', 'write'],
        clientIdVariable: 'LINEAR_CLIENT_ID',
        clientSecretVariable: 'LINEAR_CLIENT_SECRET',
        authorizationParams: null,
        tokenRequestContentType: 'json',
        usePkce: true,
      },
      customConfig: null,
      oauthDiscoveryConfig: null,
      interactiveConfig: null,
      identifyAccountLogicFunctionUniversalIdentifier: null,
      onConnectLogicFunctionUniversalIdentifier: null,
      onDisconnectLogicFunctionUniversalIdentifier: null,
      checkConnectionLogicFunctionUniversalIdentifier: null,
      createdAt: NOW,
      updatedAt: NOW,
    });
  });

  it('passes through a declared USER scope', () => {
    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: buildManifest({ scope: 'USER' }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result.scope).toBe('USER');
  });

  it('passes through the logo path when provided', () => {
    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: buildManifest({
          logo: 'public/linear-logomark.svg',
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result.logo).toBe('public/linear-logomark.svg');
  });

  it('moves the custom flow logic functions into the customConfig blob', () => {
    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: {
          universalIdentifier: PROVIDER_UID,
          name: 'linkedin',
          displayName: 'LinkedIn',
          type: 'custom',
          custom: {
            authorizeLogicFunction: {
              universalIdentifier: 'f1f1f1f1-f1f1-4f1f-f1f1-f1f1f1f1f1f1',
            },
            callbackLogicFunction: {
              universalIdentifier: 'f2f2f2f2-f2f2-4f2f-f2f2-f2f2f2f2f2f2',
            },
          },
        },
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result.type).toBe('custom');
    expect(result.oauthConfig).toBeNull();
    expect(result.customConfig).toEqual({
      authorizeLogicFunctionUniversalIdentifier:
        'f1f1f1f1-f1f1-4f1f-f1f1-f1f1f1f1f1f1',
      callbackLogicFunctionUniversalIdentifier:
        'f2f2f2f2-f2f2-4f2f-f2f2-f2f2f2f2f2f2',
    });
  });

  it('keeps only the protected resource url for an oauth-discovery provider', () => {
    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: {
          universalIdentifier: PROVIDER_UID,
          name: 'linear-mcp',
          displayName: 'Linear MCP',
          type: 'oauth-discovery',
          oauthDiscovery: { resourceUrl: 'https://mcp.linear.app/mcp' },
        },
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result).toMatchObject({
      type: 'oauth-discovery',
      oauthConfig: null,
      customConfig: null,
      oauthDiscoveryConfig: { resourceUrl: 'https://mcp.linear.app/mcp' },
    });
  });

  it('keeps the step logic function for an interactive provider', () => {
    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: {
          universalIdentifier: PROVIDER_UID,
          name: 'linkedin',
          displayName: 'LinkedIn',
          type: 'interactive',
          interactive: {
            stepLogicFunctionUniversalIdentifier:
              'f3f3f3f3-f3f3-4f3f-f3f3-f3f3f3f3f3f3',
          },
        },
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result).toMatchObject({
      type: 'interactive',
      oauthConfig: null,
      customConfig: null,
      oauthDiscoveryConfig: null,
      interactiveConfig: {
        stepLogicFunctionUniversalIdentifier:
          'f3f3f3f3-f3f3-4f3f-f3f3-f3f3f3f3f3f3',
      },
    });
  });

  it('resolves the identifyAccountLogicFunction universalIdentifier into the flat field when provided', () => {
    const identifyAccountLogicFunctionUniversalIdentifier =
      'e3e3e3e3-e3e3-4e3e-e3e3-e3e3e3e3e3e3';

    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: buildManifest({
          identifyAccountLogicFunction: {
            universalIdentifier:
              identifyAccountLogicFunctionUniversalIdentifier,
          },
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result.identifyAccountLogicFunctionUniversalIdentifier).toBe(
      identifyAccountLogicFunctionUniversalIdentifier,
    );
  });

  it('resolves the onConnectLogicFunction universalIdentifier into the flat field when provided', () => {
    const onConnectLogicFunctionUniversalIdentifier =
      'c1c1c1c1-c1c1-4c1c-c1c1-c1c1c1c1c1c1';

    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: buildManifest({
          onConnectLogicFunction: {
            universalIdentifier: onConnectLogicFunctionUniversalIdentifier,
          },
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result.onConnectLogicFunctionUniversalIdentifier).toBe(
      onConnectLogicFunctionUniversalIdentifier,
    );
  });

  it('resolves the onDisconnectLogicFunction universalIdentifier into the flat field when provided', () => {
    const onDisconnectLogicFunctionUniversalIdentifier =
      'd2d2d2d2-d2d2-4d2d-d2d2-d2d2d2d2d2d2';

    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: buildManifest({
          onDisconnectLogicFunction: {
            universalIdentifier: onDisconnectLogicFunctionUniversalIdentifier,
          },
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result.onDisconnectLogicFunctionUniversalIdentifier).toBe(
      onDisconnectLogicFunctionUniversalIdentifier,
    );
  });

  it('copies checkConnectionLogicFunctionUniversalIdentifier into the flat field when provided', () => {
    const checkConnectionLogicFunctionUniversalIdentifier =
      'e3e3e3e3-e3e3-4e3e-e3e3-e3e3e3e3e3e3';

    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: buildManifest({
          checkConnectionLogicFunctionUniversalIdentifier,
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result.checkConnectionLogicFunctionUniversalIdentifier).toBe(
      checkConnectionLogicFunctionUniversalIdentifier,
    );
  });

  it('passes through optional oauth config when provided', () => {
    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: buildManifest({
          oauth: {
            authorizationEndpoint: 'https://linear.app/oauth/authorize',
            tokenEndpoint: 'https://api.linear.app/oauth/token',
            revokeEndpoint: 'https://api.linear.app/oauth/revoke',
            scopes: ['read', 'write'],
            clientIdVariable: 'LINEAR_CLIENT_ID',
            clientSecretVariable: 'LINEAR_CLIENT_SECRET',
            authorizationParams: { prompt: 'consent' },
            tokenRequestContentType: 'form-urlencoded',
            usePkce: false,
          },
        }),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result.oauthConfig).toMatchObject({
      revokeEndpoint: 'https://api.linear.app/oauth/revoke',
      authorizationParams: { prompt: 'consent' },
      tokenRequestContentType: 'form-urlencoded',
      usePkce: false,
    });
  });

  it('defaults to json content-type and PKCE-on when oauth config omits them', () => {
    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: buildManifest(),
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result.oauthConfig?.tokenRequestContentType).toBe('json');
    expect(result.oauthConfig?.usePkce).toBe(true);
  });

  it('reads references written as universal identifiers and prefers them over the deprecated form', () => {
    const result =
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: {
          universalIdentifier: PROVIDER_UID,
          name: 'linkedin',
          displayName: 'LinkedIn',
          type: 'custom',
          custom: {
            authorizeLogicFunctionUniversalIdentifier:
              'f1f1f1f1-f1f1-4f1f-f1f1-f1f1f1f1f1f1',
            callbackLogicFunctionUniversalIdentifier:
              'f2f2f2f2-f2f2-4f2f-f2f2-f2f2f2f2f2f2',
          },
          onConnectLogicFunctionUniversalIdentifier:
            'f3f3f3f3-f3f3-4f3f-f3f3-f3f3f3f3f3f3',
          onConnectLogicFunction: {
            universalIdentifier: 'f4f4f4f4-f4f4-4f4f-f4f4-f4f4f4f4f4f4',
          },
        },
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      });

    expect(result.customConfig).toEqual({
      authorizeLogicFunctionUniversalIdentifier:
        'f1f1f1f1-f1f1-4f1f-f1f1-f1f1f1f1f1f1',
      callbackLogicFunctionUniversalIdentifier:
        'f2f2f2f2-f2f2-4f2f-f2f2-f2f2f2f2f2f2',
    });
    expect(result.onConnectLogicFunctionUniversalIdentifier).toBe(
      'f3f3f3f3-f3f3-4f3f-f3f3-f3f3f3f3f3f3',
    );
  });

  it('leaves the custom config empty for a provider without authorize or callback logic function, for the validator to refuse', () => {
    expect(
      fromConnectionProviderManifestToUniversalFlatConnectionProvider({
        connectionProviderManifest: {
          universalIdentifier: PROVIDER_UID,
          name: 'linkedin',
          displayName: 'LinkedIn',
          type: 'custom',
          custom: {},
        },
        applicationUniversalIdentifier: APP_UID,
        now: NOW,
      }).customConfig,
    ).toBeNull();
  });
});
