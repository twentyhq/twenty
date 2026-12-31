import * as http from 'http';

import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { isDefined } from 'twenty-shared/utils';

import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

const buildService = async ({
  isSafeModeEnabled,
  allowedInternalHosts,
}: {
  isSafeModeEnabled: boolean;
  allowedInternalHosts: string[];
}): Promise<SecureHttpClientService> => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      SecureHttpClientService,
      {
        provide: MetricsService,
        useValue: {
          getMeter: () => ({ createCounter: () => ({ add: jest.fn() }) }),
        },
      },
      {
        provide: TwentyConfigService,
        useValue: {
          get: (key: string) =>
            key === 'OUTBOUND_HTTP_SAFE_MODE_ENABLED'
              ? isSafeModeEnabled
              : allowedInternalHosts,
        },
      },
    ],
  }).compile();

  return moduleRef.get(SecureHttpClientService);
};

describe('SecureHttpClientService', () => {
  it('keeps the SSRF-safe agents for public-only clients when safe mode is disabled', async () => {
    const service = await buildService({
      isSafeModeEnabled: false,
      allowedInternalHosts: [],
    });

    expect(service.getHttpClient().defaults.httpsAgent).toBeUndefined();

    const publicOnlyClient = service.getHttpClient({
      shouldRestrictToPublicHosts: true,
    });

    expect(publicOnlyClient.defaults.httpAgent).toBeDefined();
    expect(publicOnlyClient.defaults.httpsAgent).toBeDefined();
  });

  it('keeps the SSRF-safe agents for public-only clients when every internal host is allowed', async () => {
    const service = await buildService({
      isSafeModeEnabled: true,
      allowedInternalHosts: ['*'],
    });

    expect(service.getHttpClient().defaults.httpsAgent).toBeUndefined();
    expect(
      service.getHttpClient({ shouldRestrictToPublicHosts: true }).defaults
        .httpsAgent,
    ).toBeDefined();
  });

  describe('fetch functions', () => {
    const receivedRequests: { contentType?: string; body: string }[] = [];
    const server = http.createServer((request, response) => {
      let body = '';

      request.on('data', (chunk) => (body += chunk));
      request.on('end', () => {
        receivedRequests.push({
          contentType: request.headers['content-type'],
          body,
        });
        response.statusCode = request.url === '/not-found' ? 404 : 200;
        response.end();
      });
    });
    let serverUrl: string;

    beforeAll(async () => {
      await new Promise<void>((resolve) =>
        server.listen(0, '127.0.0.1', resolve),
      );

      const address = server.address();

      if (!isDefined(address) || typeof address === 'string') {
        throw new Error('Test server has no port');
      }

      serverUrl = `http://127.0.0.1:${address.port}/`;
    });

    afterAll(async () => {
      await new Promise((resolve) => server.close(resolve));
    });

    beforeEach(() => {
      receivedRequests.length = 0;
    });

    const buildFetchFunctions = async (allowedInternalHosts: string[]) => {
      const service = await buildService({
        isSafeModeEnabled: true,
        allowedInternalHosts,
      });

      return {
        createFetchLike: service.createFetchLike({
          context: {
            workspaceId: 'workspace-id',
            source: 'connection-provider',
          },
          timeoutMs: 5_000,
        }),
        createSsrfSafeFetch: service.createSsrfSafeFetch(),
      };
    };

    it.each(['createFetchLike', 'createSsrfSafeFetch'] as const)(
      '%s only sends a content type with a body',
      async (functionName) => {
        const fetchFunction = (await buildFetchFunctions(['127.0.0.1']))[
          functionName
        ];

        await fetchFunction(serverUrl);
        await fetchFunction(serverUrl, { method: 'POST' });
        await fetchFunction(serverUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{"id":1}',
        });

        expect(receivedRequests).toEqual([
          { contentType: undefined, body: '' },
          { contentType: undefined, body: '' },
          { contentType: 'application/json', body: '{"id":1}' },
        ]);
      },
    );

    it('logs an HTTP error as an error', async () => {
      const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
      const { createFetchLike } = await buildFetchFunctions(['127.0.0.1']);

      const response = await createFetchLike(`${serverUrl}not-found`);

      expect(response.status).toBe(404);
      expect(log).toHaveBeenLastCalledWith(
        expect.stringContaining('outcome=http-error status=404'),
      );

      log.mockRestore();
    });

    it.each(['createFetchLike', 'createSsrfSafeFetch'] as const)(
      '%s refuses an internal host that is not allowed',
      async (functionName) => {
        const fetchFunction = (await buildFetchFunctions([]))[functionName];

        await expect(fetchFunction(serverUrl)).rejects.toThrow();
        expect(receivedRequests).toEqual([]);
      },
    );
  });
});
