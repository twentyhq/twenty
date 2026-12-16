import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { getConnectionProviderResourceUrlChangeErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-connection-provider-resource-url-change-errors.util';

const RESOURCE_URL = 'https://mcp.example.com/mcp';

describe('getConnectionProviderResourceUrlChangeErrors', () => {
  it('rejects moving a provider to another resource', () => {
    expect(
      getConnectionProviderResourceUrlChangeErrors({
        existingOAuthDiscoveryConfig: { resourceUrl: RESOURCE_URL },
        nextOAuthDiscoveryConfig: {
          resourceUrl: 'https://other.example.com/mcp',
        },
      }),
    ).toEqual([
      expect.objectContaining({
        code: ConnectionProviderExceptionCode.INVALID_CONNECTION_PROVIDER_INPUT,
      }),
    ]);
  });

  it.each([
    ['keeps the same resource', { resourceUrl: RESOURCE_URL }],
    ['does not touch the discovery config', undefined],
  ])('accepts an update that %s', (_, nextOAuthDiscoveryConfig) => {
    expect(
      getConnectionProviderResourceUrlChangeErrors({
        existingOAuthDiscoveryConfig: { resourceUrl: RESOURCE_URL },
        nextOAuthDiscoveryConfig,
      }),
    ).toEqual([]);
  });

  it('accepts an update of a provider without a resource', () => {
    expect(
      getConnectionProviderResourceUrlChangeErrors({
        existingOAuthDiscoveryConfig: null,
        nextOAuthDiscoveryConfig: null,
      }),
    ).toEqual([]);
  });
});
