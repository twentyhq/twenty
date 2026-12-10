import { once } from 'node:events';
import { connect } from 'node:net';

import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from 'vitest';

import { captureClientHello } from './utils/capture-client-hello';
import {
  echo,
  exchangeWithProxy,
  holdAfterRequestHead,
  type HostileUpstream,
  openEchoTunnel,
  relayThroughTunnel,
  startHostileUpstream,
} from './utils/hostile-peers';
import { buildConnectRequest } from './utils/start-egress-proxy';
import {
  buildEgressProxy,
  type EgressProxyProcess,
  startEgressProxyProcess,
} from './utils/start-egress-proxy-process';

const UPSTREAM_HOST = '127.0.0.1';
const ERROR_MESSAGE = 'request data that must stay out of the logs';

// Preloaded into the proxy, so a test can raise an error the proxy's own code would never let escape.
const RAISE_ON_STDIN_MODULE = `data:text/javascript,${encodeURIComponent(`
process.stdin.on('data', (data) => {
  const error = Object.assign(new Error('${ERROR_MESSAGE}'), { code: 'ERR_TEST_FAILURE' });

  if (data.toString().trim() === 'throw') {
    throw error;
  }

  Promise.reject(error);
});
`)}`;

describe('Egress proxy drains and exits on an uncaught error (integration)', () => {
  let mainPath: string;
  let upstream: HostileUpstream;
  let echoUpstream: HostileUpstream;
  let clientHello: Buffer;

  const startCrashableProxy = async () => {
    const proxy = await startEgressProxyProcess({
      mainPath,
      internalTargets: [
        `${UPSTREAM_HOST}:${upstream.port}`,
        `${UPSTREAM_HOST}:${echoUpstream.port}`,
      ],
      nodeArguments: ['--import', RAISE_ON_STDIN_MODULE],
    });

    onTestFinished(() => proxy.stop());

    return proxy;
  };

  const buildProxyAuthorization = async (proxy: EgressProxyProcess) =>
    `Proxy-Authorization: Basic ${Buffer.from(
      `twenty:${await proxy.signToken([UPSTREAM_HOST])}`,
    ).toString('base64')}`;

  const expectCrashLoggedWithoutMessage = (
    proxy: EgressProxyProcess,
    origin: string,
  ) => {
    expect(proxy.logEvents).toContainEqual(
      expect.objectContaining({
        event: 'crashed',
        origin,
        errorCode: 'ERR_TEST_FAILURE',
      }),
    );
    expect(JSON.stringify(proxy.logEvents)).not.toContain(ERROR_MESSAGE);
    expect(proxy.readStderr()).not.toContain(ERROR_MESSAGE);
  };

  beforeAll(async () => {
    [mainPath, upstream, echoUpstream, clientHello] = await Promise.all([
      buildEgressProxy(),
      startHostileUpstream(),
      startHostileUpstream(),
      captureClientHello(''),
    ]);
    echoUpstream.setBehavior(echo);
  }, 60_000);

  afterAll(() => {
    upstream.close();
    echoUpstream.close();
  });

  it('logs only the error code, refuses new connections, lets open ones finish, then exits 1', async () => {
    const proxy = await startCrashableProxy();
    const { behavior, requestHeadReceived } = holdAfterRequestHead();

    upstream.setBehavior(behavior);

    const tunnel = await openEchoTunnel({
      proxyPort: proxy.port,
      connectRequest: buildConnectRequest({
        host: UPSTREAM_HOST,
        port: echoUpstream.port,
        token: await proxy.signToken([UPSTREAM_HOST]),
      }),
      clientHello,
    });
    const forwardedRequest = exchangeWithProxy({
      proxyPort: proxy.port,
      chunks: [
        [
          `GET http://${UPSTREAM_HOST}:${upstream.port}/ HTTP/1.1`,
          `Host: ${UPSTREAM_HOST}:${upstream.port}`,
          await buildProxyAuthorization(proxy),
          '',
          '',
        ].join('\r\n'),
      ],
      onConnected: async (socket) => {
        const upstreamSocket = await requestHeadReceived;

        proxy.writeToStdin('throw');
        await vi.waitFor(() =>
          expectCrashLoggedWithoutMessage(proxy, 'uncaughtException'),
        );

        // Read after the crash on a connection still in use, since the drain closes idle ones.
        socket.write(
          'GET /health HTTP/1.1\r\nHost: proxy\r\nConnection: close\r\n\r\n',
        );
        upstreamSocket.end('HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n');
      },
    });

    const { received } = await forwardedRequest;

    expect(received.toString()).toMatch(
      /^HTTP\/1\.1 200 OK\r\n[\s\S]*HTTP\/1\.1 503 Service Unavailable\r\n/,
    );

    const refusedConnection = connect({ host: '127.0.0.1', port: proxy.port });
    const [connectionError] = await once(refusedConnection, 'error');

    expect(connectionError).toMatchObject({ code: 'ECONNREFUSED' });
    expect(await relayThroughTunnel(tunnel, 'still relaying')).toContain(
      'still relaying',
    );
    expect(proxy.isRunning()).toBe(true);

    tunnel.destroy();

    expect(await proxy.exited).toEqual({ code: 1, signal: null });
  });

  it('drains and exits 1 on an unhandled rejection', async () => {
    const proxy = await startCrashableProxy();

    proxy.writeToStdin('reject');

    expect(await proxy.exited).toEqual({ code: 1, signal: null });
    expectCrashLoggedWithoutMessage(proxy, 'unhandledRejection');
  });
});
