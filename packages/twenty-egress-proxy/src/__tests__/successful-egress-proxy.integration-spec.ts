import { once } from 'node:events';
import { connect, type Socket } from 'node:net';
import { connect as connectTls } from 'node:tls';

import { MAX_ALLOWED_OUTBOUND_HOSTS } from 'twenty-shared/constants';
import { describe, expect, it, vi } from 'vitest';

import { drainEgressProxyServer } from '../utils/drain-egress-proxy-server';
import { captureClientHello } from './utils/capture-client-hello';
import {
  ALLOWED_HOST,
  buildConnectRequest,
  RUN_IDENTITY,
  sendClientHelloUntilClosed,
  startEgressProxy,
} from './utils/start-egress-proxy';

const TLS_CLOSE_NOTIFY_ALERT = Buffer.from([
  0x15, 0x03, 0x03, 0x00, 0x02, 0x01, 0x00,
]);

describe('Egress proxy lets runs reach their declared hosts (integration)', () => {
  it('tunnels a declared host to its checked address and logs the run', async () => {
    const {
      sendConnect,
      signToken,
      upstreamPort,
      upstreamReceivedData,
      logEvents,
    } = await startEgressProxy();

    const { statusCode, socket } = await sendConnect({
      token: await signToken(),
    });

    expect(statusCode).toBe(200);

    await sendClientHelloUntilClosed({ socket, servername: ALLOWED_HOST });

    expect(upstreamReceivedData[0]?.[0]).toBe(0x16);
    await vi.waitFor(() =>
      expect(logEvents).toEqual([
        {
          event: 'opened',
          ...RUN_IDENTITY,
          host: ALLOWED_HOST,
          port: upstreamPort,
          address: '127.0.0.1',
        },
        expect.objectContaining({
          event: 'closed',
          ...RUN_IDENTITY,
          host: ALLOWED_HOST,
          port: upstreamPort,
          address: '127.0.0.1',
          closeReason: 'ended',
        }),
      ]),
    );
  });

  it('tunnels to an internal target that resolves to a private address', async () => {
    const { sendConnect, signToken, upstreamReceivedData } =
      await startEgressProxy({
        internalHosts: [ALLOWED_HOST],
        isAllowedAddress: () => false,
      });

    const { statusCode, socket } = await sendConnect({
      token: await signToken(),
    });

    expect(statusCode).toBe(200);

    await sendClientHelloUntilClosed({ socket, servername: ALLOWED_HOST });

    expect(upstreamReceivedData[0]?.[0]).toBe(0x16);
  });

  it('forwards plain HTTP to a declared host in origin form, without the token, and logs the request', async () => {
    const upstreamResponse = Buffer.from(
      'HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nok',
    );
    const {
      sendPlainHttpRequest,
      signToken,
      upstreamPort,
      upstreamReceivedData,
      logEvents,
    } = await startEgressProxy({ upstreamResponse });

    const { statusCode, responseLines } = await sendPlainHttpRequest({
      port: upstreamPort,
      method: 'POST',
      path: '/rest/companies?limit=1',
      body: '{}',
      token: await signToken(),
    });
    const forwardedRequest = Buffer.concat(upstreamReceivedData);

    expect(statusCode).toBe(200);
    expect(responseLines.at(-1)).toBe('ok');
    expect(forwardedRequest.toString().split('\r\n')).toEqual([
      'POST /rest/companies?limit=1 HTTP/1.1',
      `Host: ${ALLOWED_HOST}:${upstreamPort}`,
      'Content-Length: 2',
      'Connection: close',
      '',
      '{}',
    ]);
    await vi.waitFor(() =>
      expect(logEvents).toEqual([
        {
          event: 'forwarded',
          ...RUN_IDENTITY,
          host: ALLOWED_HOST,
          port: upstreamPort,
          address: '127.0.0.1',
          method: 'POST',
          statusCode: 200,
          bytesSent: forwardedRequest.length,
          bytesReceived: upstreamResponse.length,
          durationMs: expect.any(Number),
        },
      ]),
    );
  });

  it('drops the headers a request or a response names in its Connection header', async () => {
    const {
      sendPlainHttpRequest,
      signToken,
      upstreamPort,
      upstreamReceivedData,
    } = await startEgressProxy({
      upstreamResponse: Buffer.from(
        'HTTP/1.1 200 OK\r\nConnection: X-Upstream-Hop\r\nX-Upstream-Hop: 1\r\nX-Upstream-End: 1\r\nContent-Length: 0\r\n\r\n',
      ),
    });

    const { responseLines } = await sendPlainHttpRequest({
      port: upstreamPort,
      headerLines: [
        'Connection: X-Client-Hop',
        'X-Client-Hop: 1',
        'X-Client-End: 1',
      ],
      token: await signToken(),
    });

    expect(
      Buffer.concat(upstreamReceivedData).toString().split('\r\n'),
    ).toEqual([
      'GET / HTTP/1.1',
      `Host: ${ALLOWED_HOST}:${upstreamPort}`,
      'X-Client-End: 1',
      'Content-Length: 0',
      'Connection: close',
      '',
      '',
    ]);
    expect(responseLines).toContain('X-Upstream-End: 1');
    expect(responseLines).not.toContain('X-Upstream-Hop: 1');
  });

  it('forwards plain HTTP to an internal target that resolves to a private address', async () => {
    const { sendPlainHttpRequest, signToken, upstreamPort } =
      await startEgressProxy({
        internalHosts: [ALLOWED_HOST],
        isAllowedAddress: () => false,
        upstreamResponse: Buffer.from(
          'HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n',
        ),
      });

    const { statusCode } = await sendPlainHttpRequest({
      port: upstreamPort,
      token: await signToken(),
    });

    expect(statusCode).toBe(204);
  });

  it('forwards plain HTTP to an internal target listed with its IPv6 address written out in full', async () => {
    const { sendPlainHttpRequest, signToken, upstreamPort } =
      await startEgressProxy({
        internalHosts: ['fd00:0:0:0:0:0:0:1'],
        isAllowedAddress: () => false,
        lookupAddresses: async () => ['127.0.0.1'],
        upstreamResponse: Buffer.from(
          'HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n',
        ),
      });

    const { statusCode } = await sendPlainHttpRequest({
      host: '[fd00:0:0:0:0:0:0:1]',
      port: upstreamPort,
      token: await signToken({ allowedOutboundHosts: ['fd00::1'] }),
    });

    expect(statusCode).toBe(204);
  });

  it('accepts a token carrying the longest host list an app can declare', async () => {
    const { sendConnect, signToken } = await startEgressProxy();
    const longHosts = Array.from(
      { length: MAX_ALLOWED_OUTBOUND_HOSTS },
      (_, index) =>
        `${index}${'a'.repeat(60)}.${'b'.repeat(60)}.${'c'.repeat(60)}.${'d'.repeat(60)}.test`,
    );

    const { statusCode, socket } = await sendConnect({
      token: await signToken({
        allowedOutboundHosts: [ALLOWED_HOST, ...longHosts],
      }),
    });

    socket.destroy();

    expect(statusCode).toBe(200);
  });

  it('closes a tunnel when its token expires', async () => {
    const { sendConnect, signToken, logEvents } = await startEgressProxy({
      isUpstreamKeptOpen: true,
    });

    const { socket } = await sendConnect({
      token: await signToken({ exp: Math.floor(Date.now() / 1_000) + 1 }),
    });

    await sendClientHelloUntilClosed({ socket, servername: ALLOWED_HOST });

    await vi.waitFor(() =>
      expect(logEvents.at(-1)).toEqual(
        expect.objectContaining({
          event: 'closed',
          closeReason: 'token-expired',
        }),
      ),
    );
  });

  it('closes a tunnel that stays idle', async () => {
    const { sendConnect, signToken, logEvents } = await startEgressProxy({
      isUpstreamKeptOpen: true,
      idleTimeoutMs: 50,
    });

    const { socket } = await sendConnect({ token: await signToken() });

    await sendClientHelloUntilClosed({ socket, servername: ALLOWED_HOST });

    await vi.waitFor(() =>
      expect(logEvents.at(-1)).toEqual(
        expect.objectContaining({ event: 'closed', closeReason: 'idle' }),
      ),
    );
  });

  it('closes the upstream connection as soon as the client leaves before its TLS handshake', async () => {
    const { sendConnect, signToken, upstreamServer, logEvents } =
      await startEgressProxy();
    const upstreamConnection = once(upstreamServer, 'connection');

    const { statusCode, socket } = await sendConnect({
      token: await signToken(),
    });
    const [upstreamSocket]: Socket[] = await upstreamConnection;

    expect(statusCode).toBe(200);

    socket.end();
    await once(upstreamSocket, 'close');

    expect(logEvents).toEqual([]);
  });

  it('closes the upstream connection when the client resets while the proxy connects upstream', async () => {
    let clientSocket: Socket | undefined;
    const { proxyPort, upstreamPort, upstreamServer, signToken, logEvents } =
      await startEgressProxy({
        // Called right before the upstream connect, so the reset lands while it is in flight.
        isAllowedAddress: (address) => {
          clientSocket?.resetAndDestroy();

          return address === '127.0.0.1';
        },
      });
    const upstreamConnection = once(upstreamServer, 'connection');
    const token = await signToken();

    clientSocket = connect({ host: '127.0.0.1', port: proxyPort });
    clientSocket.on('error', () => undefined);
    clientSocket.write(
      buildConnectRequest({ host: ALLOWED_HOST, port: upstreamPort, token }),
    );

    const [upstreamSocket]: Socket[] = await upstreamConnection;

    await once(upstreamSocket, 'close');

    expect(logEvents).toEqual([]);
  });

  it('keeps a tunnel open after its upstream closes until the client has read the whole response', async () => {
    const response = Buffer.alloc(64 * 1_024, 120);
    const { sendConnect, signToken, upstreamServer, logEvents } =
      await startEgressProxy({ upstreamResponse: response });
    const upstreamConnection = once(upstreamServer, 'connection');

    const { socket } = await sendConnect({ token: await signToken() });
    const [upstreamSocket]: Socket[] = await upstreamConnection;

    socket.pause();
    socket.write(await captureClientHello(ALLOWED_HOST));
    await once(upstreamSocket, 'close');
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(logEvents.map(({ event }) => event)).toEqual(['opened']);

    let receivedByteCount = 0;

    socket.on('data', (chunk: Buffer) => {
      receivedByteCount += chunk.length;
    });
    socket.resume();
    await once(socket, 'close');

    expect(receivedByteCount).toBe(response.length);
    await vi.waitFor(() =>
      expect(logEvents.at(-1)).toEqual(
        expect.objectContaining({ event: 'closed', closeReason: 'ended' }),
      ),
    );
  });

  it("closes a tunnel and frees its workspace's slot when a TLS client leaves after its upstream closed", async () => {
    const { proxyPort, upstreamPort, signToken, sendConnect, logEvents } =
      await startEgressProxy({
        upstreamResponse: Buffer.from('response'),
        maxTunnelsPerWorkspace: 1,
      });
    const token = await signToken();
    const tlsClient = connect({
      host: '127.0.0.1',
      port: proxyPort,
      allowHalfOpen: true,
    });

    tlsClient.write(
      buildConnectRequest({ host: ALLOWED_HOST, port: upstreamPort, token }),
    );
    await once(tlsClient, 'data');
    tlsClient.write(await captureClientHello(ALLOWED_HOST));
    tlsClient.resume();
    await once(tlsClient, 'end');
    // A TLS client answers the server's close with close_notify, then its FIN.
    tlsClient.end(TLS_CLOSE_NOTIFY_ALERT);

    await vi.waitFor(() =>
      expect(logEvents.at(-1)).toEqual(
        expect.objectContaining({ event: 'closed', closeReason: 'ended' }),
      ),
    );
    expect((await sendConnect({ token })).statusCode).toBe(200);
  });

  it("closes a tunnel and frees its workspace's slot when its upstream resets before the client's TLS handshake", async () => {
    const { upstreamServer, sendConnect, signToken, logEvents } =
      await startEgressProxy({ maxTunnelsPerWorkspace: 1 });
    const upstreamConnection = once(upstreamServer, 'connection');
    const token = await signToken();
    const { socket } = await sendConnect({ token });
    const [upstreamSocket]: Socket[] = await upstreamConnection;

    upstreamSocket.resetAndDestroy();
    await once(upstreamSocket, 'close');
    socket.on('error', () => undefined);
    socket.write(await captureClientHello(ALLOWED_HOST));

    await vi.waitFor(() =>
      expect(logEvents.at(-1)).toEqual(
        expect.objectContaining({ event: 'closed', closeReason: 'ended' }),
      ),
    );
    expect(socket.destroyed).toBe(true);
    expect((await sendConnect({ token })).statusCode).toBe(200);
  });

  it('stops accepting connections on drain but lets open tunnels finish', async () => {
    const { sendConnect, signToken, proxyServer, proxyPort } =
      await startEgressProxy({ isUpstreamKeptOpen: true });

    const { socket } = await sendConnect({ token: await signToken() });
    const tlsSocket = connectTls({ socket, servername: ALLOWED_HOST });

    tlsSocket.on('error', () => tlsSocket.destroy());

    let isDrained = false;
    const drained = drainEgressProxyServer({
      server: proxyServer,
      gracePeriodMs: 60_000,
    }).then(() => {
      isDrained = true;
    });

    const newConnection = connect({ host: '127.0.0.1', port: proxyPort });
    const [newConnectionError] = await once(newConnection, 'error');

    expect(newConnectionError).toMatchObject({ code: 'ECONNREFUSED' });
    expect(isDrained).toBe(false);

    socket.destroy();
    await drained;

    expect(isDrained).toBe(true);
  });

  it('answers health checks', async () => {
    const { proxyPort } = await startEgressProxy();

    const response = await fetch(`http://127.0.0.1:${proxyPort}/health`);

    expect(response.status).toBe(200);
  });
});
