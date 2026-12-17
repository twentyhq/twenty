import { createServer, type Server } from 'http';
import { type AddressInfo } from 'net';

import { defineIsolatedFunctionHandler } from 'src/engine/core-modules/isolated-function/utils/define-isolated-function-handler.util';

const ORIGIN_URL = 'http://origin.invalid/report.csv';

const listenOnFreePort = async (server: Server): Promise<string> => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
};

describe('defineIsolatedFunctionHandler', () => {
  let proxyServer: Server;
  let proxyUrl: string;
  const proxiedRequestUrls: string[] = [];

  const fetchOrigin = defineIsolatedFunctionHandler(
    async ({ url }: { url: string }) => {
      const response = await fetch(url);

      return response.text();
    },
  );

  beforeAll(async () => {
    jest.useRealTimers();

    proxyServer = createServer((request, response) => {
      proxiedRequestUrls.push(request.url ?? '');
      response.writeHead(200).end('through the proxy');
    });

    proxyUrl = await listenOnFreePort(proxyServer);
  });

  afterAll(async () => {
    await new Promise((resolve) => proxyServer.close(resolve));
  });

  it('should pass the payload to the handler and return its result', async () => {
    const echo = defineIsolatedFunctionHandler(
      async ({ name }: { name: string }) => `Hello ${name}`,
    );

    expect(await echo({ payload: { name: 'Acme' } })).toBe('Hello Acme');
  });

  it('should send requests through the egress proxy only for the invocation that carries it', async () => {
    expect(
      await fetchOrigin({
        payload: { url: ORIGIN_URL },
        egressProxyUrl: proxyUrl,
      }),
    ).toBe('through the proxy');
    expect(proxiedRequestUrls).toEqual([ORIGIN_URL]);

    await expect(
      fetchOrigin({ payload: { url: ORIGIN_URL } }),
    ).rejects.toThrow();
    expect(proxiedRequestUrls).toEqual([ORIGIN_URL]);
  });
});
