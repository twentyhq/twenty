import { once } from 'node:events';
import { type Server } from 'node:http';
import { connect, createServer, type Socket } from 'node:net';
import { connect as connectTls } from 'node:tls';

import { MAX_ALLOWED_OUTBOUND_HOSTS } from 'twenty-shared/constants';
import {
  type EgressProxyTokenClaims,
  signEgressProxyToken,
} from 'twenty-shared/logic-function';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createEgressProxyServer } from '../create-egress-proxy-server';
import { type EgressProxyOptions } from '../open-egress-tunnel';
import { type EgressProxyLogEvent } from '../types/egress-proxy-log-event.type';
import { drainEgressProxyServer } from '../utils/drain-egress-proxy-server';
import { listenOnRandomPort } from './utils/listen-on-random-port';

const ALLOWED_HOST = 'api.example.test';
const RUN_IDENTITY = {
  workspaceId: 'workspace-id',
  logicFunctionId: 'logic-function-id',
};

describe('Egress proxy (integration)', () => {
  let privateKey: CryptoKey;
  let proxyServer: Server;
  let proxyPort: number;
  let upstreamServer: ReturnType<typeof createServer>;
  let upstreamPort: number;
  let upstreamReceivedData: Buffer[];
  let logEvents: EgressProxyLogEvent[];
  let allowedAddress: string;
  let isUpstreamKeptOpen: boolean;
  let proxyOptions: EgressProxyOptions;

  const signToken = (claims: Partial<EgressProxyTokenClaims> = {}) =>
    signEgressProxyToken({
      claims: {
        ...RUN_IDENTITY,
        allowedOutboundHosts: [ALLOWED_HOST],
        exp: Math.floor(Date.now() / 1_000) + 60,
        ...claims,
      },
      privateKey,
    });

  const sendConnect = async ({
    host = ALLOWED_HOST,
    port = upstreamPort,
    token,
  }: {
    host?: string;
    port?: number;
    token: string | null;
  }): Promise<{ statusCode: number; socket: Socket }> => {
    const socket = connect({ host: '127.0.0.1', port: proxyPort });
    const proxyAuthorizationHeaders =
      token === null
        ? []
        : [
            `Proxy-Authorization: Basic ${Buffer.from(`twenty:${token}`).toString('base64')}`,
          ];

    socket.write(
      [
        `CONNECT ${host}:${port} HTTP/1.1`,
        `Host: ${host}:${port}`,
        ...proxyAuthorizationHeaders,
        '',
        '',
      ].join('\r\n'),
    );

    const [response]: Buffer[] = await once(socket, 'data');

    return { statusCode: Number(response.toString().split(' ')[1]), socket };
  };

  const sendClientHelloUntilClosed = async ({
    socket,
    servername,
  }: {
    socket: Socket;
    servername: string;
  }) => {
    const tlsSocket = connectTls({ socket, servername });

    tlsSocket.on('error', () => tlsSocket.destroy());
    await once(socket, 'close');
  };

  beforeEach(async () => {
    upstreamReceivedData = [];
    logEvents = [];
    allowedAddress = '127.0.0.1';
    isUpstreamKeptOpen = false;

    upstreamServer = createServer((socket) => {
      socket.on('error', () => socket.destroy());
      socket.on('data', (data) => {
        upstreamReceivedData.push(data);

        if (!isUpstreamKeptOpen) {
          socket.destroy();
        }
      });
    });
    upstreamPort = await listenOnRandomPort(upstreamServer);

    const keyPair = await crypto.subtle.generateKey('Ed25519', false, [
      'sign',
      'verify',
    ]);

    privateKey = keyPair.privateKey;
    proxyOptions = {
      tokenPublicKeys: [keyPair.publicKey],
      idleTimeoutMs: 60_000,
      lookupAddresses: async (hostname) =>
        hostname.endsWith('.test') ? ['127.0.0.1'] : [],
      isAllowedAddress: (address) => address === allowedAddress,
      log: (logEvent) => logEvents.push(logEvent),
    };
    proxyServer = createEgressProxyServer(proxyOptions);
    proxyPort = await listenOnRandomPort(proxyServer);
  });

  afterEach(() => {
    proxyServer.close();
    upstreamServer.close();
  });

  it('tunnels a declared host to its checked address and logs the run', async () => {
    const { statusCode, socket } = await sendConnect({
      token: await signToken(),
    });

    expect(statusCode).toBe(200);

    await sendClientHelloUntilClosed({ socket, servername: ALLOWED_HOST });

    expect(upstreamReceivedData[0]?.[0]).toBe(0x16);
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
    ]);
  });

  it('closes a tunnel when its token expires', async () => {
    isUpstreamKeptOpen = true;

    const { socket } = await sendConnect({
      token: await signToken({ exp: Math.floor(Date.now() / 1_000) + 1 }),
    });

    await sendClientHelloUntilClosed({ socket, servername: ALLOWED_HOST });

    expect(logEvents.at(-1)).toEqual(
      expect.objectContaining({
        event: 'closed',
        closeReason: 'token-expired',
      }),
    );
  });

  it('closes a tunnel that stays idle', async () => {
    isUpstreamKeptOpen = true;
    proxyOptions.idleTimeoutMs = 50;

    const { socket } = await sendConnect({ token: await signToken() });

    await sendClientHelloUntilClosed({ socket, servername: ALLOWED_HOST });

    expect(logEvents.at(-1)).toEqual(
      expect.objectContaining({ event: 'closed', closeReason: 'idle' }),
    );
  });

  it('accepts a token carrying the longest host list an app can declare', async () => {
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

  it('asks for credentials when the token is missing, expired or forged', async () => {
    const forgedToken = await signEgressProxyToken({
      claims: {
        ...RUN_IDENTITY,
        allowedOutboundHosts: [ALLOWED_HOST],
        exp: 2 ** 31,
      },
      privateKey: (
        await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify'])
      ).privateKey,
    });

    for (const token of [
      null,
      await signToken({ exp: Math.floor(Date.now() / 1_000) - 1 }),
      forgedToken,
    ]) {
      expect((await sendConnect({ token })).statusCode).toBe(407);
    }

    expect(logEvents).toEqual(
      Array(3).fill(
        expect.objectContaining({ event: 'refused', reason: 'invalid-token' }),
      ),
    );
  });

  it.each([
    {
      reason: 'host-not-allowed',
      statusCode: 403,
      request: { host: 'other.example.test' },
    },
    {
      reason: 'dns-failure',
      statusCode: 502,
      request: { host: 'unresolved.example.com' },
      allowedOutboundHosts: ['unresolved.example.com'],
    },
  ])(
    'refuses with $statusCode for $reason',
    async ({ reason, statusCode, request, allowedOutboundHosts }) => {
      const response = await sendConnect({
        ...request,
        token: await signToken(
          allowedOutboundHosts ? { allowedOutboundHosts } : {},
        ),
      });

      expect(response.statusCode).toBe(statusCode);
      expect(logEvents).toEqual([
        expect.objectContaining({ event: 'refused', reason, ...RUN_IDENTITY }),
      ]);
    },
  );

  it('refuses a host that resolves to a non-public address', async () => {
    allowedAddress = '203.0.113.1';

    const { statusCode } = await sendConnect({ token: await signToken() });

    expect(statusCode).toBe(403);
    expect(logEvents).toEqual([
      expect.objectContaining({ reason: 'address-not-allowed' }),
    ]);
  });

  it('closes the tunnel when the TLS server name is not the requested host', async () => {
    const { statusCode, socket } = await sendConnect({
      token: await signToken(),
    });

    expect(statusCode).toBe(200);

    await sendClientHelloUntilClosed({
      socket,
      servername: 'other.example.test',
    });

    expect(upstreamReceivedData).toEqual([]);
    expect(logEvents).toEqual([
      expect.objectContaining({ reason: 'server-name-mismatch' }),
    ]);
  });

  it('closes a tunnel that does not start with TLS', async () => {
    const { statusCode, socket } = await sendConnect({
      token: await signToken(),
    });

    expect(statusCode).toBe(200);

    socket.write('EHLO twenty.example.test\r\n');
    await once(socket, 'close');

    expect(upstreamReceivedData).toEqual([]);
    expect(logEvents).toEqual([
      expect.objectContaining({ reason: 'server-name-mismatch' }),
    ]);
  });

  it('stops accepting connections on drain but lets open tunnels finish', async () => {
    isUpstreamKeptOpen = true;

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
    const response = await fetch(`http://127.0.0.1:${proxyPort}/health`);

    expect(response.status).toBe(200);
  });
});
