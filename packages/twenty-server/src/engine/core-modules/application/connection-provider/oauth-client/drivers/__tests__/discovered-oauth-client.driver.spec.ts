import { Test } from '@nestjs/testing';

import { type FetchLike } from '@modelcontextprotocol/client';

import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { type ConnectionProviderEntity } from 'src/engine/core-modules/application/connection-provider/connection-provider.entity';
import { DiscoveredOAuthClientDriver } from 'src/engine/core-modules/application/connection-provider/oauth-client/drivers/discovered-oauth-client.driver';
import { ConnectionProviderDiscoveredOAuthClientService } from 'src/engine/core-modules/application/connection-provider/oauth-discovery/services/connection-provider-discovered-oauth-client.service';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

const RESOURCE_URL = 'https://mcp.acme.com/';
const RAW_PROVIDER_ERROR = '{"error":{"message":"Unrecognized request URL"}}';

const PROVIDER = {
  id: 'connection-provider-id',
  name: 'mcp-acme',
  displayName: 'Acme',
  type: 'oauth-discovery',
  oauthDiscoveryConfig: { resourceUrl: RESOURCE_URL },
} as ConnectionProviderEntity;

const buildDriver = async (fetchFunction: FetchLike) => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      DiscoveredOAuthClientDriver,
      {
        provide: ConnectionProviderDiscoveredOAuthClientService,
        useValue: { findStoredClient: async () => null },
      },
      {
        provide: SecureHttpClientService,
        useValue: { createFetchLike: () => fetchFunction },
      },
      {
        provide: TwentyConfigService,
        useValue: { get: () => 'http://localhost:3000' },
      },
      {
        provide: DomainServerConfigService,
        useValue: { getFrontUrl: () => new URL('http://localhost:3001') },
      },
    ],
  }).compile();

  return moduleRef.get(DiscoveredOAuthClientDriver);
};

describe('DiscoveredOAuthClientDriver', () => {
  it.each<{ description: string; fetchFunction: FetchLike; detail: string }>([
    {
      description: 'refuses the client registration',
      fetchFunction: async (url) =>
        url.toString().endsWith('/register')
          ? new Response(RAW_PROVIDER_ERROR, { status: 404 })
          : new Response(null, { status: 404 }),
      detail: RAW_PROVIDER_ERROR,
    },
    {
      description: 'cannot be reached',
      fetchFunction: async () => {
        throw new Error('connect ECONNREFUSED');
      },
      detail: 'connect ECONNREFUSED',
    },
    {
      description: 'describes another resource',
      fetchFunction: async (url) =>
        url.toString().includes('oauth-protected-resource')
          ? Response.json({ resource: 'https://other.com/' })
          : new Response(null, { status: 401 }),
      detail: 'https://other.com/',
    },
  ])(
    'names the provider to the user and keeps the details in the error when it $description',
    async ({ fetchFunction, detail }) => {
      const driver = await buildDriver(fetchFunction);

      await expect(
        driver.resolveForAuthorization({
          provider: PROVIDER,
          workspaceId: 'workspace-id',
        }),
      ).rejects.toMatchObject({
        code: ConnectionProviderExceptionCode.OAUTH_DISCOVERY_FAILED,
        message: expect.stringContaining(detail),
        userFriendlyMessage: {
          message:
            'We could not connect to {providerName}. Try again, or contact support if it keeps failing.',
          values: { providerName: 'Acme' },
        },
      });
    },
  );
});
