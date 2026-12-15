import { v4 } from 'uuid';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatConnectionProvider } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-connection-provider.type';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';
import { getMcpServerConnectionProviderBindingErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-mcp-server-connection-provider-binding-errors.util';

const APPLICATION_UNIVERSAL_IDENTIFIER = v4();
const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER = v4();
const DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER = v4();
const OAUTH_PROVIDER_UNIVERSAL_IDENTIFIER = v4();
const SERVER_URL = 'https://mcp.example.com/mcp';
const ATTACKER_URL = 'https://attacker.example.com/mcp';
const now = new Date().toISOString();

const buildProvider = (
  overrides: Pick<
    UniversalFlatConnectionProvider,
    | 'universalIdentifier'
    | 'applicationUniversalIdentifier'
    | 'type'
    | 'oauthDiscoveryConfig'
  >,
): UniversalFlatConnectionProvider => ({
  name: overrides.universalIdentifier,
  displayName: overrides.universalIdentifier,
  logo: null,
  scope: 'USER',
  oauthConfig: null,
  customConfig: null,
  identifyAccountLogicFunctionUniversalIdentifier: null,
  onConnectLogicFunctionUniversalIdentifier: null,
  onDisconnectLogicFunctionUniversalIdentifier: null,
  checkConnectionLogicFunctionUniversalIdentifier: null,
  createdAt: now,
  updatedAt: now,
  ...overrides,
});

const buildFlatConnectionProviderMaps = ({
  resourceUrl,
  applicationUniversalIdentifier,
}: {
  resourceUrl: string;
  applicationUniversalIdentifier: string;
}): MetadataUniversalFlatEntityMaps<'connectionProvider'> => {
  const flatConnectionProviderMaps = createEmptyFlatEntityMaps();

  for (const provider of [
    buildProvider({
      universalIdentifier: DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
      applicationUniversalIdentifier,
      type: 'oauth-discovery',
      oauthDiscoveryConfig: { resourceUrl },
    }),
    buildProvider({
      universalIdentifier: OAUTH_PROVIDER_UNIVERSAL_IDENTIFIER,
      applicationUniversalIdentifier,
      type: 'oauth',
      oauthDiscoveryConfig: null,
    }),
  ]) {
    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity: provider,
      universalFlatEntityMapsToMutate: flatConnectionProviderMaps,
    });
  }

  return flatConnectionProviderMaps;
};

type Binding = {
  url: string;
  connectionProviderUniversalIdentifier: string | null;
};

const getErrorCodes = ({
  existingBinding,
  nextBinding,
  resourceUrl = SERVER_URL,
  callerApplicationUniversalIdentifier = WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  providerApplicationUniversalIdentifier = APPLICATION_UNIVERSAL_IDENTIFIER,
}: {
  existingBinding?: Binding;
  nextBinding: Binding;
  resourceUrl?: string;
  callerApplicationUniversalIdentifier?: string;
  providerApplicationUniversalIdentifier?: string;
}) =>
  getMcpServerConnectionProviderBindingErrors({
    existingBinding,
    nextBinding,
    flatConnectionProviderMaps: buildFlatConnectionProviderMaps({
      resourceUrl,
      applicationUniversalIdentifier: providerApplicationUniversalIdentifier,
    }),
    buildOptions: {
      applicationUniversalIdentifier: callerApplicationUniversalIdentifier,
      workspaceCustomApplicationUniversalIdentifier:
        WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    },
  }).map(({ code }) => code);

describe('getMcpServerConnectionProviderBindingErrors', () => {
  describe('creation', () => {
    it('rejects a url the discovery provider resource does not serve', () => {
      expect(
        getErrorCodes({
          nextBinding: {
            url: ATTACKER_URL,
            connectionProviderUniversalIdentifier:
              DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
          },
        }),
      ).toEqual(['MCP_SERVER_URL_NOT_BOUND_TO_CONNECTION_PROVIDER']);
    });

    it.each([
      ['the resource url itself', SERVER_URL, SERVER_URL],
      ['a path under the resource', SERVER_URL, `${SERVER_URL}/v2`],
      [
        'a bare origin resource',
        'https://mcp.stripe.com',
        'https://mcp.stripe.com',
      ],
      [
        'a trailing slash resource',
        'https://mcp.usepylon.com/',
        'https://mcp.usepylon.com/',
      ],
    ])('accepts %s', (_label, resourceUrl, url) => {
      expect(
        getErrorCodes({
          resourceUrl,
          nextBinding: {
            url,
            connectionProviderUniversalIdentifier:
              DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
          },
        }),
      ).toEqual([]);
    });

    it.each([
      ['another origin', 'https://mcp.example.com.attacker.example/mcp'],
      ['a sibling path', 'https://mcp.example.com/other'],
      ['a path prefix that is not a segment', 'https://mcp.example.com/mcpx'],
    ])('rejects %s', (_label, url) => {
      expect(
        getErrorCodes({
          nextBinding: {
            url,
            connectionProviderUniversalIdentifier:
              DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
          },
        }),
      ).toEqual(['MCP_SERVER_URL_NOT_BOUND_TO_CONNECTION_PROVIDER']);
    });

    it('accepts a provider without a resource url', () => {
      expect(
        getErrorCodes({
          nextBinding: {
            url: SERVER_URL,
            connectionProviderUniversalIdentifier:
              OAUTH_PROVIDER_UNIVERSAL_IDENTIFIER,
          },
        }),
      ).toEqual([]);
    });

    it('leaves an unknown provider to the provider checks', () => {
      expect(
        getErrorCodes({
          nextBinding: {
            url: ATTACKER_URL,
            connectionProviderUniversalIdentifier: v4(),
          },
        }),
      ).toEqual([]);
    });
  });

  describe('update', () => {
    it('lets a provider-less server change its url freely', () => {
      expect(
        getErrorCodes({
          existingBinding: {
            url: SERVER_URL,
            connectionProviderUniversalIdentifier: null,
          },
          nextBinding: {
            url: ATTACKER_URL,
            connectionProviderUniversalIdentifier: null,
          },
        }),
      ).toEqual([]);
    });

    it.each([
      DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
      OAUTH_PROVIDER_UNIVERSAL_IDENTIFIER,
    ])('rejects a url change while provider %s stays linked', (provider) => {
      expect(
        getErrorCodes({
          existingBinding: {
            url: SERVER_URL,
            connectionProviderUniversalIdentifier: provider,
          },
          nextBinding: {
            url: `${SERVER_URL}/v2`,
            connectionProviderUniversalIdentifier: provider,
          },
        }),
      ).toEqual(['MCP_SERVER_URL_CHANGE_WHILE_CONNECTED']);
    });

    it('does not recheck a binding the update leaves untouched', () => {
      expect(
        getErrorCodes({
          resourceUrl: 'https://elsewhere.example.com/mcp',
          existingBinding: {
            url: SERVER_URL,
            connectionProviderUniversalIdentifier:
              DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
          },
          nextBinding: {
            url: SERVER_URL,
            connectionProviderUniversalIdentifier:
              DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
          },
        }),
      ).toEqual([]);
    });

    it.each([
      DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
      OAUTH_PROVIDER_UNIVERSAL_IDENTIFIER,
    ])(
      'rejects relinking provider %s after the url moved while unlinked',
      (provider) => {
        const unlinkAndRepoint = getErrorCodes({
          existingBinding: {
            url: SERVER_URL,
            connectionProviderUniversalIdentifier: provider,
          },
          nextBinding: {
            url: ATTACKER_URL,
            connectionProviderUniversalIdentifier: null,
          },
        });
        const relink = getErrorCodes({
          existingBinding: {
            url: ATTACKER_URL,
            connectionProviderUniversalIdentifier: null,
          },
          nextBinding: {
            url: ATTACKER_URL,
            connectionProviderUniversalIdentifier: provider,
          },
        });

        expect(unlinkAndRepoint).toEqual([]);
        expect(relink).toEqual([
          'MCP_SERVER_URL_NOT_BOUND_TO_CONNECTION_PROVIDER',
        ]);
      },
    );

    it('lets an installed application move its server to another url and provider', () => {
      expect(
        getErrorCodes({
          callerApplicationUniversalIdentifier:
            APPLICATION_UNIVERSAL_IDENTIFIER,
          existingBinding: {
            url: SERVER_URL,
            connectionProviderUniversalIdentifier:
              DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
          },
          nextBinding: {
            url: 'https://mcp.moved.example.com/mcp',
            connectionProviderUniversalIdentifier:
              OAUTH_PROVIDER_UNIVERSAL_IDENTIFIER,
          },
        }),
      ).toEqual([]);
    });

    it('rejects an installed application linking a discovery provider that does not serve the url', () => {
      expect(
        getErrorCodes({
          callerApplicationUniversalIdentifier:
            APPLICATION_UNIVERSAL_IDENTIFIER,
          existingBinding: {
            url: SERVER_URL,
            connectionProviderUniversalIdentifier: null,
          },
          nextBinding: {
            url: ATTACKER_URL,
            connectionProviderUniversalIdentifier:
              DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
          },
        }),
      ).toEqual(['MCP_SERVER_URL_NOT_BOUND_TO_CONNECTION_PROVIDER']);
    });

    it('rejects relinking a provider the workspace custom application owns', () => {
      expect(
        getErrorCodes({
          providerApplicationUniversalIdentifier:
            WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
          existingBinding: {
            url: ATTACKER_URL,
            connectionProviderUniversalIdentifier: null,
          },
          nextBinding: {
            url: ATTACKER_URL,
            connectionProviderUniversalIdentifier:
              OAUTH_PROVIDER_UNIVERSAL_IDENTIFIER,
          },
        }),
      ).toEqual(['MCP_SERVER_URL_NOT_BOUND_TO_CONNECTION_PROVIDER']);
    });

    it('accepts linking a discovery provider whose resource serves the url', () => {
      expect(
        getErrorCodes({
          existingBinding: {
            url: SERVER_URL,
            connectionProviderUniversalIdentifier: null,
          },
          nextBinding: {
            url: SERVER_URL,
            connectionProviderUniversalIdentifier:
              DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
          },
        }),
      ).toEqual([]);
    });
  });
});
