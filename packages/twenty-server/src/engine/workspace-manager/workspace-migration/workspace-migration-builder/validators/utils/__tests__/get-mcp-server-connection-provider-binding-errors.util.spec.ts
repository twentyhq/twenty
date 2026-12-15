import { v4 } from 'uuid';

import {
  ATTACKER_URL,
  buildFlatConnectionProviderMaps,
  DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
  OAUTH_PROVIDER_UNIVERSAL_IDENTIFIER,
  SERVER_URL,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/__tests__/mcp-server-connection-provider-binding.test-util';
import { getMcpServerConnectionProviderBindingErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-mcp-server-connection-provider-binding-errors.util';

const getErrorCodes = ({
  binding,
  resourceUrl = SERVER_URL,
}: {
  binding: {
    url: string;
    connectionProviderUniversalIdentifier: string | null;
  };
  resourceUrl?: string;
}) =>
  getMcpServerConnectionProviderBindingErrors({
    binding,
    flatConnectionProviderMaps: buildFlatConnectionProviderMaps({
      resourceUrl,
      applicationUniversalIdentifier: v4(),
    }),
  }).map(({ code }) => code);

describe('getMcpServerConnectionProviderBindingErrors', () => {
  it('rejects a url the discovery provider resource does not serve', () => {
    expect(
      getErrorCodes({
        binding: {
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
        binding: {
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
        binding: {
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
        binding: {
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
        binding: {
          url: ATTACKER_URL,
          connectionProviderUniversalIdentifier: v4(),
        },
      }),
    ).toEqual([]);
  });
});
