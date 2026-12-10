import { once } from 'node:events';
import { Agent, type IncomingMessage, request } from 'node:http';
import { connect, type Socket } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

import { signEgressProxyToken } from 'twenty-shared/logic-function';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import {
  ALLOWED_HOST,
  buildConnectRequest,
  type EgressProxyTestContext,
  RUN_IDENTITY,
  sendClientHelloUntilClosed,
  startEgressProxy,
} from './utils/start-egress-proxy';

type RefusedTestCase = {
  title: string;
  host?: string;
  port?: number;
  internalHosts?: string[];
  isAllowedAddress?: (address: string) => boolean;
  buildToken: (
    signToken: EgressProxyTestContext['signToken'],
  ) => Promise<string | null>;
};

const refusedTestCases: RefusedTestCase[] = [
  {
    title: 'a missing token',
    buildToken: async () => null,
  },
  {
    title: 'an expired token',
    buildToken: (signToken) =>
      signToken({ exp: Math.floor(Date.now() / 1_000) - 1 }),
  },
  {
    title: 'a token signed with another key',
    buildToken: async () =>
      signEgressProxyToken({
        claims: {
          ...RUN_IDENTITY,
          allowedOutboundHosts: [ALLOWED_HOST],
          exp: 2 ** 31,
        },
        privateKey: (
          await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify'])
        ).privateKey,
      }),
  },
  {
    title: 'a host the token does not allow',
    host: 'other.example.test',
    buildToken: (signToken) => signToken(),
  },
  {
    title: 'a host that does not resolve',
    host: 'unresolved.example.com',
    buildToken: (signToken) =>
      signToken({ allowedOutboundHosts: ['unresolved.example.com'] }),
  },
  {
    title: 'an unlisted private address',
    internalHosts: ['internal.example.test'],
    isAllowedAddress: () => false,
    buildToken: (signToken) => signToken(),
  },
  {
    title: 'an internal target on another port',
    internalHosts: [ALLOWED_HOST],
    isAllowedAddress: () => false,
    buildToken: (signToken) => signToken(),
  },
  {
    title: 'an unreachable upstream',
    port: 1,
    buildToken: (signToken) => signToken(),
  },
];

const TUNNEL_TARGET_MATCHER = {
  logEvents: [{ target: expect.stringContaining(`${ALLOWED_HOST}:`) }],
};

describe('Egress proxy refuses what a run is not allowed to reach (integration)', () => {
  it.each(refusedTestCases)(
    'refuses $title',
    async ({
      host,
      port = 443,
      internalHosts,
      isAllowedAddress,
      buildToken,
    }) => {
      const { sendConnect, signToken, logEvents } = await startEgressProxy({
        internalHosts,
        isAllowedAddress,
      });

      const { responseLines } = await sendConnect({
        host,
        port,
        token: await buildToken(signToken),
      });

      expect({ responseLines, logEvents }).toMatchSnapshot();
    },
  );

  it.each(refusedTestCases)(
    'refuses $title over plain HTTP',
    async ({
      host,
      port = 80,
      internalHosts,
      isAllowedAddress,
      buildToken,
    }) => {
      const {
        sendPlainHttpRequest,
        signToken,
        upstreamReceivedData,
        logEvents,
      } = await startEgressProxy({ internalHosts, isAllowedAddress });

      const { responseLines } = await sendPlainHttpRequest({
        host,
        port,
        token: await buildToken(signToken),
      });

      expect(upstreamReceivedData).toEqual([]);
      expect({ responseLines, logEvents }).toMatchSnapshot();
    },
  );

  it('checks the token of each plain HTTP request on a kept-alive connection', async () => {
    const { proxyServer, proxyPort, upstreamPort, signToken } =
      await startEgressProxy({
        upstreamResponse: Buffer.from(
          'HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n',
        ),
      });
    const agent = new Agent({ keepAlive: true, maxSockets: 1 });
    let proxyConnectionCount = 0;

    proxyServer.on('connection', () => proxyConnectionCount++);
    onTestFinished(() => agent.destroy());

    const sendThroughAgent = async (
      token: string,
    ): Promise<number | undefined> => {
      const upstreamRequest = request({
        agent,
        host: '127.0.0.1',
        port: proxyPort,
        path: `http://${ALLOWED_HOST}:${upstreamPort}/`,
        headers: {
          'Proxy-Authorization': `Basic ${Buffer.from(`twenty:${token}`).toString('base64')}`,
        },
      }).end();
      const [response]: IncomingMessage[] = await once(
        upstreamRequest,
        'response',
      );

      response.resume();
      await once(response, 'end');

      return response.statusCode;
    };

    const statusCodes = [
      await sendThroughAgent(await signToken()),
      await sendThroughAgent(
        await signToken({ exp: Math.floor(Date.now() / 1_000) - 1 }),
      ),
    ];

    expect(statusCodes).toEqual([204, 407]);
    expect(proxyConnectionCount).toBe(1);
  });

  it('closes a forwarded response that the internal target cuts short', async () => {
    const { sendPlainHttpRequest, signToken, upstreamPort, logEvents } =
      await startEgressProxy({
        upstreamResponse: Buffer.from(
          'HTTP/1.1 200 OK\r\nContent-Length: 10\r\n\r\nabc',
        ),
      });

    const { statusCode, responseLines } = await sendPlainHttpRequest({
      port: upstreamPort,
      token: await signToken(),
    });

    expect(statusCode).toBe(200);
    expect(responseLines.at(-1)).toBe('abc');
    await vi.waitFor(() =>
      expect(logEvents).toEqual([
        expect.objectContaining({ event: 'forwarded', statusCode: 200 }),
      ]),
    );
  });

  it('forwards a complete upstream response even when bytes follow it', async () => {
    const { sendPlainHttpRequest, signToken, upstreamPort } =
      await startEgressProxy({
        upstreamResponse: Buffer.from(
          'HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nokgarbage',
        ),
      });

    const { statusCode, responseLines } = await sendPlainHttpRequest({
      port: upstreamPort,
      token: await signToken(),
    });

    expect(statusCode).toBe(200);
    expect(responseLines.at(-1)).toBe('ok');
  });

  it.each([
    { title: 'a status code below 100', responseHead: 'HTTP/1.1 099 Low' },
    {
      title: 'a control character in the reason phrase',
      responseHead: 'HTTP/1.1 200 O\u0001K',
    },
    {
      title: 'a switch to another protocol',
      responseHead:
        'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade',
    },
    {
      title: 'a switch to another protocol without an Upgrade header',
      responseHead: 'HTTP/1.1 101 Switching Protocols',
    },
  ])(
    'answers 502 to an upstream response with $title',
    async ({ responseHead }) => {
      const { sendPlainHttpRequest, signToken, upstreamPort, logEvents } =
        await startEgressProxy({
          upstreamResponse: Buffer.from(
            `${responseHead}\r\nContent-Length: 0\r\n\r\n`,
          ),
        });

      const { responseLines } = await sendPlainHttpRequest({
        port: upstreamPort,
        token: await signToken(),
      });

      expect(responseLines).toEqual([
        'HTTP/1.1 502 Bad Gateway',
        'Content-Length: 0',
        'Connection: close',
        '',
        '',
      ]);
      await vi.waitFor(() =>
        expect(logEvents).toEqual([
          expect.objectContaining({ event: 'forwarded', statusCode: 502 }),
        ]),
      );
    },
  );

  it('answers 503 past the soft connection cap', async () => {
    const { holdIdleConnections, sendConnect, signToken, logEvents } =
      await startEgressProxy({ maxConnections: 1 });

    await holdIdleConnections(1);

    const { responseLines } = await sendConnect({
      port: 443,
      token: await signToken(),
    });

    expect({ responseLines, logEvents }).toMatchSnapshot();
  });

  it('reports itself unhealthy past the soft connection cap, so the load balancer sends new connections elsewhere', async () => {
    const { holdIdleConnections, proxyPort } = await startEgressProxy({
      maxConnections: 1,
    });

    await holdIdleConnections(1);

    const response = await fetch(`http://127.0.0.1:${proxyPort}/health`);

    expect(response.status).toBe(503);
  });

  it('drops connections past the hard connection cap, 10% above the soft one', async () => {
    const { holdIdleConnections, sendConnect, signToken, logEvents } =
      await startEgressProxy({ maxConnections: 1 });

    await holdIdleConnections(2);

    const { responseLines } = await sendConnect({
      port: 443,
      token: await signToken(),
    });

    expect({ responseLines, logEvents }).toMatchSnapshot();
  });

  it("refuses a workspace's tunnels past its cap, without affecting other workspaces", async () => {
    const { upstreamServer, sendConnect, signToken, logEvents } =
      await startEgressProxy({ maxTunnelsPerWorkspace: 1 });
    const upstreamConnection = once(upstreamServer, 'connection');

    const firstTunnel = await sendConnect({ token: await signToken() });
    const [firstUpstreamSocket]: Socket[] = await upstreamConnection;
    const refusedTunnel = await sendConnect({
      port: 443,
      token: await signToken(),
    });
    const otherWorkspaceTunnel = await sendConnect({
      token: await signToken({ workspaceId: 'other-workspace-id' }),
    });

    firstTunnel.socket.destroy();
    await once(firstUpstreamSocket, 'close');

    const tunnelAfterRelease = await sendConnect({ token: await signToken() });

    otherWorkspaceTunnel.socket.destroy();
    tunnelAfterRelease.socket.destroy();

    expect([
      firstTunnel.statusCode,
      otherWorkspaceTunnel.statusCode,
      tunnelAfterRelease.statusCode,
    ]).toEqual([200, 200, 200]);
    expect({
      responseLines: refusedTunnel.responseLines,
      logEvents,
    }).toMatchSnapshot();
  });

  it("refuses a workspace's CONNECTs past its cap while earlier ones still wait on DNS", async () => {
    const { promise: firstLookupStarted, resolve: startFirstLookup } =
      Promise.withResolvers<void>();
    const { proxyPort, sendConnect, signToken, logEvents } =
      await startEgressProxy({
        maxTunnelsPerWorkspace: 1,
        lookupAddresses: () => {
          startFirstLookup();

          return new Promise<string[]>(() => undefined);
        },
      });
    const token = await signToken();
    const pendingConnection = connect({ host: '127.0.0.1', port: proxyPort });

    pendingConnection.on('error', () => undefined);
    pendingConnection.write(
      buildConnectRequest({ host: ALLOWED_HOST, port: 443, token }),
    );
    await firstLookupStarted;

    const { responseLines } = await sendConnect({ port: 443, token });

    pendingConnection.destroy();

    expect({ responseLines, logEvents }).toMatchSnapshot();
  });

  it('closes a CONNECT whose client ends its side before the proxy checks its token', async () => {
    const { proxyPort, upstreamPort, signToken, logEvents } =
      await startEgressProxy();
    const token = await signToken();
    const leavingConnection = connect({ host: '127.0.0.1', port: proxyPort });

    leavingConnection.on('error', () => undefined);
    leavingConnection.resume();
    leavingConnection.end(
      buildConnectRequest({ host: ALLOWED_HOST, port: upstreamPort, token }),
    );
    await once(leavingConnection, 'close');

    expect(logEvents).toEqual([]);
  });

  it("frees a workspace's slot when a CONNECT client ends its side while the proxy resolves DNS", async () => {
    let lookupCount = 0;
    let finishLookups: () => void = () => undefined;
    const lookupsFinished = new Promise<void>((resolve) => {
      finishLookups = resolve;
    });
    const { proxyPort, upstreamPort, sendConnect, signToken } =
      await startEgressProxy({
        maxTunnelsPerWorkspace: 1,
        lookupAddresses: async () => {
          lookupCount++;
          await lookupsFinished;

          return ['127.0.0.1'];
        },
      });
    const token = await signToken();
    const leavingConnection = connect({ host: '127.0.0.1', port: proxyPort });

    leavingConnection.on('error', () => undefined);
    leavingConnection.write(
      buildConnectRequest({ host: ALLOWED_HOST, port: upstreamPort, token }),
    );
    await vi.waitFor(() => expect(lookupCount).toBe(1));
    leavingConnection.end();
    await once(leavingConnection, 'finish');
    await sleep(50);
    finishLookups();

    await vi.waitFor(async () => {
      const { statusCode, socket } = await sendConnect({ token });

      socket.destroy();
      expect(statusCode).toBe(200);
    });
  });

  it('logs an unexpected error and closes the connection', async () => {
    const { sendConnect, signToken, logEvents } = await startEgressProxy({
      lookupAddresses: () => {
        throw new Error('Unexpected lookup failure');
      },
    });

    const { responseLines } = await sendConnect({
      port: 443,
      token: await signToken(),
    });

    expect({ responseLines, logEvents }).toMatchSnapshot();
  });

  it('closes the tunnel when the TLS server name is not the requested host', async () => {
    const { sendConnect, signToken, upstreamReceivedData, logEvents } =
      await startEgressProxy();

    const { responseLines, socket } = await sendConnect({
      token: await signToken(),
    });

    await sendClientHelloUntilClosed({
      socket,
      servername: 'other.example.test',
    });

    expect(upstreamReceivedData).toEqual([]);
    expect({ responseLines, logEvents }).toMatchSnapshot(TUNNEL_TARGET_MATCHER);
  });

  it('closes a tunnel that does not start with TLS', async () => {
    const { sendConnect, signToken, upstreamReceivedData, logEvents } =
      await startEgressProxy();

    const { responseLines, socket } = await sendConnect({
      token: await signToken(),
    });

    socket.write('EHLO twenty.example.test\r\n');
    await once(socket, 'close');

    expect(upstreamReceivedData).toEqual([]);
    expect({ responseLines, logEvents }).toMatchSnapshot(TUNNEL_TARGET_MATCHER);
  });
});
