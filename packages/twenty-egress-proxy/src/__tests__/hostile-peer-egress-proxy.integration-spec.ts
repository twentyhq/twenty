import { type Socket } from 'node:net';

import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { captureClientHello } from './utils/capture-client-hello';
import {
  afterRequestHead,
  answerThenEnd,
  answerThenReset,
  echo,
  exchangeWithProxy,
  holdAfterRequestHead,
  type HostileUpstream,
  openEchoTunnel,
  readUntil,
  relayThroughTunnel,
  startHostileUpstream,
  type UpstreamBehavior,
} from './utils/hostile-peers';
import { buildConnectRequest } from './utils/start-egress-proxy';
import {
  buildEgressProxy,
  type EgressProxyProcess,
  getHealthStatusCode,
  startEgressProxyProcess,
} from './utils/start-egress-proxy-process';

const UPSTREAM_HOST = '127.0.0.1';
const EMPTY_OK = 'HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n';
const BAD_GATEWAY_STATUS_LINE = 'HTTP/1.1 502 Bad Gateway';

type MalformedResponseTestCase = {
  title: string;
  response: string;
  expectedStatusLine?: string;
};

// Each is written by the upstream right after it reads the forwarded request head, then the upstream ends.
const malformedResponseTestCases: MalformedResponseTestCase[] = [
  {
    title: 'a status code below 100',
    response: 'HTTP/1.1 099 Low\r\nContent-Length: 0\r\n\r\n',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: 'a zero status code',
    response: 'HTTP/1.1 000 Zero\r\nContent-Length: 0\r\n\r\n',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: 'a four-digit status code',
    response: 'HTTP/1.1 1000 Big\r\nContent-Length: 0\r\n\r\n',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: 'a control character in the reason phrase',
    response: 'HTTP/1.1 200 O\u0001K\r\nContent-Length: 0\r\n\r\n',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: 'DEL in the reason phrase',
    response: 'HTTP/1.1 200 O\u007fK\r\nContent-Length: 0\r\n\r\n',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: 'NUL in the reason phrase',
    response: 'HTTP/1.1 200 O\u0000K\r\nContent-Length: 0\r\n\r\n',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: 'bare LF line endings',
    response: 'HTTP/1.1 200 OK\nContent-Length: 0\n\n',
  },
  { title: 'a non-HTTP protocol name', response: 'ICY 200 OK\r\n\r\n' },
  {
    title: 'an unknown HTTP version',
    response: 'HTTP/9.9 200 OK\r\nContent-Length: 0\r\n\r\n',
  },
  {
    title: 'garbage instead of a status line',
    response: 'not http at all\r\n\r\n',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: 'nothing at all',
    response: '',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: '100 Continue before the response',
    response: `HTTP/1.1 100 Continue\r\n\r\n${EMPTY_OK}`,
    expectedStatusLine: 'HTTP/1.1 200 OK',
  },
  {
    title: '103 Early Hints before the response',
    response: `HTTP/1.1 103 Early Hints\r\nLink: </style.css>; rel=preload\r\n\r\n${EMPTY_OK}`,
    expectedStatusLine: 'HTTP/1.1 200 OK',
  },
  {
    title: 'an undefined informational status before the response',
    response: `HTTP/1.1 199 Odd\r\n\r\n${EMPTY_OK}`,
    expectedStatusLine: 'HTTP/1.1 200 OK',
  },
  {
    title: 'an informational status with a control character',
    response: `HTTP/1.1 103 E\u0001\r\n\r\n${EMPTY_OK}`,
  },
  {
    title: 'an informational status and nothing else',
    response: 'HTTP/1.1 102 Processing\r\n\r\n',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: '101 Switching Protocols',
    response:
      'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\nraw bytes',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: '101 Switching Protocols without an Upgrade header',
    response: 'HTTP/1.1 101 Switching Protocols\r\n\r\n',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: 'a 204 with a body',
    response: 'HTTP/1.1 204 No Content\r\nContent-Length: 4\r\n\r\nbody',
  },
  {
    title: 'an oversized header',
    response: `HTTP/1.1 200 OK\r\nX-Big: ${'a'.repeat(100_000)}\r\nContent-Length: 0\r\n\r\n`,
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: 'thousands of headers',
    response: `HTTP/1.1 200 OK\r\n${'X-Many: a\r\n'.repeat(3_000)}Content-Length: 0\r\n\r\n`,
  },
  {
    title: 'a space in a header name',
    response: 'HTTP/1.1 200 OK\r\nBad Name: value\r\nContent-Length: 0\r\n\r\n',
  },
  {
    title: 'a control character in a header name',
    response: 'HTTP/1.1 200 OK\r\nX-\u0001: value\r\nContent-Length: 0\r\n\r\n',
  },
  {
    title: 'a control character in a header value',
    response:
      'HTTP/1.1 200 OK\r\nX-Value: a\u0001b\r\nContent-Length: 0\r\n\r\n',
  },
  {
    title: 'DEL in a header value',
    response:
      'HTTP/1.1 200 OK\r\nX-Value: a\u007fb\r\nContent-Length: 0\r\n\r\n',
  },
  {
    title: 'NUL in a header value',
    response:
      'HTTP/1.1 200 OK\r\nX-Value: a\u0000b\r\nContent-Length: 0\r\n\r\n',
  },
  {
    title: 'a bare CR in a header value',
    response: 'HTTP/1.1 200 OK\r\nX-Value: a\rb\r\nContent-Length: 0\r\n\r\n',
  },
  {
    title: 'a header line without a colon',
    response: 'HTTP/1.1 200 OK\r\nNoColon\r\nContent-Length: 0\r\n\r\n',
  },
  {
    title: 'a folded header',
    response:
      'HTTP/1.1 200 OK\r\nX-Folded: a\r\n b\r\nContent-Length: 0\r\n\r\n',
  },
  {
    title: 'non-ASCII bytes in a header name',
    response: 'HTTP/1.1 200 OK\r\nX-Ü: value\r\nContent-Length: 0\r\n\r\n',
  },
  {
    title: 'conflicting Content-Length headers',
    response:
      'HTTP/1.1 200 OK\r\nContent-Length: 1\r\nContent-Length: 2\r\n\r\nab',
  },
  {
    title: 'Content-Length and Transfer-Encoding together',
    response:
      'HTTP/1.1 200 OK\r\nContent-Length: 4\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\n',
  },
  {
    title: 'an invalid Content-Length',
    response: 'HTTP/1.1 200 OK\r\nContent-Length: abc\r\n\r\n',
  },
  {
    title: 'a negative Content-Length',
    response: 'HTTP/1.1 200 OK\r\nContent-Length: -1\r\n\r\n',
  },
  {
    title: 'an invalid chunk size',
    response: 'HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\nzz\r\n',
  },
  {
    title: 'a chunked body cut short',
    response: 'HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n10\r\nabc',
  },
  {
    title: 'a body shorter than its Content-Length',
    response: 'HTTP/1.1 200 OK\r\nContent-Length: 100\r\n\r\nabc',
  },
  {
    title: 'a status line and no headers',
    response: 'HTTP/1.1 200 OK\r\n',
    expectedStatusLine: BAD_GATEWAY_STATUS_LINE,
  },
  {
    title: 'a second response after the first',
    response: `${EMPTY_OK}${EMPTY_OK}garbage`,
    expectedStatusLine: 'HTTP/1.1 200 OK',
  },
];

type UpstreamBehaviorTestCase = { title: string; behavior: UpstreamBehavior };

type TunnelEnd = (sockets: {
  clientSocket: Socket;
  upstreamSocket: Socket;
}) => void;

const upstreamResetTestCases: UpstreamBehaviorTestCase[] = [
  {
    title: 'as soon as it accepts the connection',
    behavior: (socket) => socket.resetAndDestroy(),
  },
  {
    title: 'after the request head',
    behavior: afterRequestHead((socket) => socket.resetAndDestroy()),
  },
  {
    title: 'in the middle of the status line',
    behavior: answerThenReset('HTTP/1.1 2'),
  },
  {
    title: 'in the middle of the headers',
    behavior: answerThenReset('HTTP/1.1 200 OK\r\nContent-Le'),
  },
  {
    title: 'after the headers',
    behavior: answerThenReset('HTTP/1.1 200 OK\r\nContent-Length: 100\r\n\r\n'),
  },
  {
    title: 'in the middle of the body',
    behavior: answerThenReset(
      'HTTP/1.1 200 OK\r\nContent-Length: 100\r\n\r\nabc',
    ),
  },
  {
    title: 'in the middle of a chunk',
    behavior: answerThenReset(
      'HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n10\r\nabc',
    ),
  },
  {
    title: 'after a complete response',
    behavior: answerThenReset(EMPTY_OK),
  },
];

describe('Egress proxy survives hostile peers (integration)', () => {
  let mainPath: string;
  let upstream: HostileUpstream;
  let echoUpstream: HostileUpstream;
  let clientHello: Buffer;
  let proxy: EgressProxyProcess;
  let bystanderTunnel: Socket;

  const buildProxyAuthorization = async () =>
    `Proxy-Authorization: Basic ${Buffer.from(
      `twenty:${await proxy.signToken([UPSTREAM_HOST])}`,
    ).toString('base64')}`;

  const buildPlainHttpRequest = async ({
    method = 'GET',
    path = '/',
    headers = [],
    body = '',
    isLast = true,
  }: {
    method?: string;
    path?: string;
    headers?: string[];
    body?: string;
    isLast?: boolean;
  } = {}): Promise<string> =>
    [
      `${method} http://${UPSTREAM_HOST}:${upstream.port}${path} HTTP/1.1`,
      `Host: ${UPSTREAM_HOST}:${upstream.port}`,
      await buildProxyAuthorization(),
      ...headers,
      ...(isLast ? ['Connection: close'] : []),
      `Content-Length: ${Buffer.byteLength(body)}`,
      '',
      body,
    ].join('\r\n');

  const buildTunnelRequest = async (port: number) =>
    buildConnectRequest({
      host: UPSTREAM_HOST,
      port,
      token: await proxy.signToken([UPSTREAM_HOST]),
    });

  let pingCount = 0;

  // Also checks a tunnel opened before the hostile exchange still relays, as other runs' tunnels must.
  const expectProxyToStayUp = async () => {
    const ping = `ping-${pingCount++}`;

    expect(await relayThroughTunnel(bystanderTunnel, ping)).toContain(ping);
    expect(proxy.isRunning()).toBe(true);
    expect(await getHealthStatusCode(proxy.port)).toBe(200);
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

  beforeEach(async () => {
    if (!proxy?.isRunning()) {
      proxy = await startEgressProxyProcess({
        mainPath,
        internalTargets: [
          `${UPSTREAM_HOST}:${upstream.port}`,
          `${UPSTREAM_HOST}:${echoUpstream.port}`,
        ],
      });
    }

    bystanderTunnel = await openEchoTunnel({
      proxyPort: proxy.port,
      connectRequest: await buildTunnelRequest(echoUpstream.port),
      clientHello,
    });
  });

  afterEach(() => {
    bystanderTunnel.destroy();
  });

  afterAll(async () => {
    await proxy.stop();
    upstream.close();
    echoUpstream.close();
  });

  describe('over plain HTTP', () => {
    it.each(malformedResponseTestCases)(
      'survives an upstream answering with $title',
      async ({ response, expectedStatusLine }) => {
        upstream.setBehavior(answerThenEnd(response));

        const { statusLine } = await exchangeWithProxy({
          proxyPort: proxy.port,
          chunks: [await buildPlainHttpRequest()],
        });

        if (expectedStatusLine !== undefined) {
          expect(statusLine).toBe(expectedStatusLine);
        }
        await expectProxyToStayUp();
      },
    );

    it.each(upstreamResetTestCases)(
      'survives an upstream resetting $title',
      async ({ behavior }) => {
        upstream.setBehavior(behavior);

        await exchangeWithProxy({
          proxyPort: proxy.port,
          chunks: [await buildPlainHttpRequest()],
        });

        await expectProxyToStayUp();
      },
    );

    it('survives a client resetting in the middle of its request head', async () => {
      upstream.setBehavior(answerThenEnd(EMPTY_OK));

      const request = await buildPlainHttpRequest();

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [request.slice(0, request.length / 2)],
        onConnected: (socket) => {
          socket.resetAndDestroy();
        },
      });

      await expectProxyToStayUp();
    });

    it('survives a client resetting in the middle of its request body', async () => {
      const { behavior, requestHeadReceived } = holdAfterRequestHead();

      upstream.setBehavior(behavior);

      const request = await buildPlainHttpRequest({
        method: 'POST',
        body: 'a'.repeat(1_000),
      });

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [request.slice(0, -500)],
        onConnected: async (socket) => {
          await requestHeadReceived;
          socket.resetAndDestroy();
        },
      });

      await expectProxyToStayUp();
    });

    it('survives a client resetting while the upstream has not answered', async () => {
      const { behavior, requestHeadReceived } = holdAfterRequestHead();

      upstream.setBehavior(behavior);

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [await buildPlainHttpRequest()],
        onConnected: async (socket) => {
          await requestHeadReceived;
          socket.resetAndDestroy();
        },
      });

      await expectProxyToStayUp();
    });

    it('survives a client ending its side while the upstream has not answered', async () => {
      const { behavior, requestHeadReceived } = holdAfterRequestHead();

      upstream.setBehavior(behavior);

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [await buildPlainHttpRequest()],
        onConnected: async (socket) => {
          const upstreamSocket = await requestHeadReceived;

          socket.end();
          upstreamSocket.end(EMPTY_OK);
        },
      });

      await expectProxyToStayUp();
    });

    it('survives a client resetting in the middle of the response body', async () => {
      const { behavior, requestHeadReceived } = holdAfterRequestHead();

      upstream.setBehavior(behavior);

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [await buildPlainHttpRequest()],
        onConnected: async (socket) => {
          const upstreamSocket = await requestHeadReceived;

          upstreamSocket.write(
            'HTTP/1.1 200 OK\r\nContent-Length: 100\r\n\r\nabc',
          );
          await readUntil(socket, 'abc');
          socket.resetAndDestroy();
        },
      });

      await expectProxyToStayUp();
    });

    it('survives a client resetting as soon as it sent its request', async () => {
      upstream.setBehavior(answerThenEnd(EMPTY_OK));

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [await buildPlainHttpRequest()],
        onConnected: (socket) => {
          socket.resetAndDestroy();
        },
      });

      await expectProxyToStayUp();
    });

    it.each([
      { title: 'DEL', value: 'a\u007fb' },
      { title: 'a control character', value: 'a\u0001b' },
      { title: 'non-ASCII bytes', value: 'aÿb' },
    ])('survives a request header value with $title', async ({ value }) => {
      upstream.setBehavior(answerThenEnd(EMPTY_OK));

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [
          Buffer.from(
            await buildPlainHttpRequest({ headers: [`X-Value: ${value}`] }),
            'latin1',
          ),
        ],
      });

      await expectProxyToStayUp();
    });

    it('survives an oversized request head', async () => {
      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [
          await buildPlainHttpRequest({
            headers: [`X-Big: ${'a'.repeat(100_000)}`],
          }),
        ],
      });

      await expectProxyToStayUp();
    });

    it('answers pipelined requests in order', async () => {
      const requestCount = 20;

      // Answers later requests first, so only the proxy keeps the replies in order.
      upstream.setBehavior(
        afterRequestHead((socket, requestHead) => {
          const index = requestHead.split(' ')[1].slice(1);

          setTimeout(
            () =>
              socket.end(
                `HTTP/1.1 200 OK\r\nContent-Length: ${index.length}\r\n\r\n${index}`,
              ),
            (requestCount - Number(index)) * 5,
          );
        }),
      );

      const requests = await Promise.all(
        Array.from({ length: requestCount }, (_, index) =>
          buildPlainHttpRequest({
            path: `/${index}`,
            isLast: index === requestCount - 1,
          }),
        ),
      );

      const { received } = await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [requests.join('')],
      });

      expect(
        [...received.toString().matchAll(/\r\n\r\n(\d+)/g)].map(
          ([, body]) => body,
        ),
      ).toEqual(Array.from({ length: requestCount }, (_, index) => `${index}`));
      await expectProxyToStayUp();
    });

    it('survives pipelined requests whose first upstream answer is malformed', async () => {
      upstream.setBehavior(
        answerThenEnd('HTTP/1.1 099 Low\r\nContent-Length: 0\r\n\r\n'),
      );

      const { statusLine } = await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [
          (
            await Promise.all([
              buildPlainHttpRequest({ isLast: false }),
              buildPlainHttpRequest({ isLast: false }),
              buildPlainHttpRequest(),
            ])
          ).join(''),
        ],
      });

      expect(statusLine).toBe(BAD_GATEWAY_STATUS_LINE);
      await expectProxyToStayUp();
    });

    it('survives a client resetting while pipelined requests wait on their upstream', async () => {
      const { behavior, requestHeadReceived } = holdAfterRequestHead();

      upstream.setBehavior(behavior);

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [
          (
            await Promise.all([
              buildPlainHttpRequest({ isLast: false }),
              buildPlainHttpRequest(),
            ])
          ).join(''),
        ],
        onConnected: async (socket) => {
          await requestHeadReceived;
          socket.resetAndDestroy();
        },
      });

      await expectProxyToStayUp();
    });

    it('survives a CONNECT pipelined behind a plain HTTP request', async () => {
      const { behavior, requestHeadReceived } = holdAfterRequestHead();

      upstream.setBehavior(behavior);

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [
          await buildPlainHttpRequest({ isLast: false }),
          await buildTunnelRequest(echoUpstream.port),
          clientHello,
        ],
        onConnected: async () => {
          const upstreamSocket = await requestHeadReceived;

          upstreamSocket.end(
            'HTTP/1.1 200 OK\r\nContent-Length: 100\r\n\r\nabc',
          );
        },
      });

      await expectProxyToStayUp();
    });
  });

  describe('over CONNECT', () => {
    it('survives a client resetting right after its CONNECT', async () => {
      upstream.setBehavior(echo);

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [await buildTunnelRequest(upstream.port)],
        onConnected: (socket) => {
          socket.resetAndDestroy();
        },
      });

      await expectProxyToStayUp();
    });

    it('survives a client resetting before its ClientHello', async () => {
      upstream.setBehavior(echo);

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [await buildTunnelRequest(upstream.port)],
        onConnected: async (socket) => {
          await readUntil(socket, '\r\n\r\n');
          socket.resetAndDestroy();
        },
      });

      await expectProxyToStayUp();
    });

    it.each([
      { title: 'resetting', end: (socket: Socket) => socket.resetAndDestroy() },
      { title: 'ending its side', end: (socket: Socket) => socket.end() },
    ])(
      'survives a client $title in the middle of its ClientHello',
      async ({ end }) => {
        upstream.setBehavior(echo);

        await exchangeWithProxy({
          proxyPort: proxy.port,
          chunks: [
            await buildTunnelRequest(upstream.port),
            clientHello.subarray(0, 10),
          ],
          onConnected: async (socket) => {
            await readUntil(socket, '\r\n\r\n');
            end(socket);
          },
        });

        await expectProxyToStayUp();
      },
    );

    it.each([
      { title: 'garbage', data: Buffer.from('EHLO example.test\r\n') },
      {
        title: 'a TLS record that claims more than it carries',
        data: Buffer.from([0x16, 0x03, 0x01, 0x40, 0x00, 0x01, 0xff, 0xff]),
      },
      {
        title: 'a ClientHello whose lengths overflow its record',
        data: Buffer.concat([
          Buffer.from([0x16, 0x03, 0x01, 0x00, 0x30, 0x01, 0xff, 0xff, 0xff]),
          Buffer.alloc(0x2c, 0xff),
        ]),
      },
    ])(
      'survives a client sending $title instead of a ClientHello',
      async ({ data }) => {
        upstream.setBehavior(echo);

        await exchangeWithProxy({
          proxyPort: proxy.port,
          chunks: [await buildTunnelRequest(upstream.port), data],
          onConnected: (socket) => {
            socket.end();
          },
        });

        await expectProxyToStayUp();
      },
    );

    it.each<UpstreamBehaviorTestCase>([
      {
        title: 'resets as soon as it accepts the connection',
        behavior: (socket) => socket.resetAndDestroy(),
      },
      {
        title: 'resets after the ClientHello',
        behavior: (socket) => {
          socket.once('data', () => socket.resetAndDestroy());
        },
      },
      {
        title: 'ends after the ClientHello',
        behavior: (socket) => {
          socket.once('data', () => socket.end('bye'));
        },
      },
      {
        title: 'speaks first',
        behavior: (socket) => socket.end('220 upstream ready\r\n'),
      },
    ])('survives an upstream that $title', async ({ behavior }) => {
      upstream.setBehavior(behavior);

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [await buildTunnelRequest(upstream.port), clientHello],
      });

      await expectProxyToStayUp();
    });

    it.each<{ title: string; end: TunnelEnd }>([
      {
        title: 'the client resets',
        end: ({ clientSocket }) => clientSocket.resetAndDestroy(),
      },
      {
        title: 'the client ends its side',
        end: ({ clientSocket }) => clientSocket.end(),
      },
      {
        title: 'the upstream resets',
        end: ({ upstreamSocket }) => upstreamSocket.resetAndDestroy(),
      },
      {
        title: 'both sides reset at once',
        end: ({ clientSocket, upstreamSocket }) => {
          clientSocket.resetAndDestroy();
          upstreamSocket.resetAndDestroy();
        },
      },
    ])('survives a relaying tunnel where $title', async ({ end }) => {
      const { promise: upstreamConnected, resolve } =
        Promise.withResolvers<Socket>();

      upstream.setBehavior((socket) => {
        socket.pipe(socket);
        resolve(socket);
      });

      await exchangeWithProxy({
        proxyPort: proxy.port,
        chunks: [await buildTunnelRequest(upstream.port), clientHello],
        onConnected: async (clientSocket) => {
          await readUntil(clientSocket, clientHello);
          clientSocket.write('relayed');
          await readUntil(clientSocket, 'relayed');
          end({ clientSocket, upstreamSocket: await upstreamConnected });
        },
      });

      await expectProxyToStayUp();
    });
  });
});
