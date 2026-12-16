import { v4 } from 'uuid';

import {
  ATTACKER_URL,
  buildFlatConnectionProviderMaps,
  DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
  OAUTH_PROVIDER_UNIVERSAL_IDENTIFIER,
  SERVER_URL,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/__tests__/mcp-server-connection-provider-binding.test-util';
import { getMcpServerConnectionProviderBindingUpdateErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-mcp-server-connection-provider-binding-update-errors.util';

const APPLICATION_UNIVERSAL_IDENTIFIER = v4();
const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER = v4();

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
  existingBinding: Binding;
  nextBinding: Binding;
  resourceUrl?: string;
  callerApplicationUniversalIdentifier?: string;
  providerApplicationUniversalIdentifier?: string;
}) =>
  getMcpServerConnectionProviderBindingUpdateErrors({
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

describe('getMcpServerConnectionProviderBindingUpdateErrors', () => {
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
        callerApplicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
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
        callerApplicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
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
