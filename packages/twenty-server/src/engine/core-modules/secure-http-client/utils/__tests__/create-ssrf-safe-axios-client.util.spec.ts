import { once } from 'events';
import { createServer as createHttpServer } from 'http';
import { type AddressInfo, createServer, type Socket } from 'net';

import { createSsrfSafeAxiosClient } from 'src/engine/core-modules/secure-http-client/utils/create-ssrf-safe-axios-client.util';

// Sockets and AbortSignal.timeout need real timers.
jest.useRealTimers();

const EGRESS_PROXY_TOKEN = 'header.payload.signature-with_url-safe-characters';

const startRefusingProxy = async () => {
  const firstChunks: string[] = [];
  const server = createServer((socket) => {
    socket.once('data', (chunk) => {
      firstChunks.push(chunk.toString('latin1'));
      socket.end(
        'HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n',
      );
    });
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  return {
    firstChunks,
    url: `http://twenty:${EGRESS_PROXY_TOKEN}@127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => server.close(),
  };
};

describe('createSsrfSafeAxiosClient with an egress proxy', () => {
  it.each([
    ['https://api.example.com/path', 'CONNECT api.example.com:443 HTTP/1.1'],
    ['http://api.example.com/path', 'GET http://api.example.com/path HTTP/1.1'],
  ])(
    'sends %s through the proxy with its token',
    async (targetUrl, expectedRequestLine) => {
      const egressProxy = await startRefusingProxy();

      try {
        const httpClient = createSsrfSafeAxiosClient({
          allowedInternalHosts: [],
          egressProxyUrl: egressProxy.url,
        });

        await expect(httpClient.get(targetUrl)).rejects.toBeDefined();

        const [firstChunk] = egressProxy.firstChunks;

        expect(firstChunk.split('\r\n')[0]).toBe(expectedRequestLine);
        expect(firstChunk.toLowerCase()).toContain(
          `proxy-authorization: basic ${Buffer.from(`twenty:${EGRESS_PROXY_TOKEN}`).toString('base64')}`.toLowerCase(),
        );
      } finally {
        egressProxy.close();
      }
    },
  );

  it('never sends the requests of two workspaces over the same connection', async () => {
    const sockets = new Set<Socket>();
    const egressProxy = createHttpServer((request, response) => {
      sockets.add(request.socket);
      response.end('ok');
    });

    egressProxy.listen(0, '127.0.0.1');
    await once(egressProxy, 'listening');

    const { port } = egressProxy.address() as AddressInfo;

    try {
      for (const token of ['first-workspace-token', 'second-workspace-token']) {
        const httpClient = createSsrfSafeAxiosClient({
          allowedInternalHosts: [],
          egressProxyUrl: `http://twenty:${token}@127.0.0.1:${port}`,
        });

        expect((await httpClient.get('http://api.example.com/')).data).toBe(
          'ok',
        );
      }

      expect(sockets.size).toBe(2);
    } finally {
      egressProxy.closeAllConnections();
      egressProxy.close();
    }
  });
});
