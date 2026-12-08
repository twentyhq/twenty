import { once } from 'node:events';
import { type Server } from 'node:http';
import { connect, createServer, type Socket } from 'node:net';
import { connect as connectTls } from 'node:tls';

import {
  type EgressProxyTokenClaims,
  signEgressProxyToken,
} from 'twenty-shared/logic-function';
import { onTestFinished } from 'vitest';

import { createEgressProxyServer } from '../../create-egress-proxy-server';
import { type EgressProxyLogEvent } from '../../types/egress-proxy-log-event.type';
import { listenOnRandomPort } from './listen-on-random-port';

export const ALLOWED_HOST = 'api.example.test';

export const RUN_IDENTITY = {
  workspaceId: 'workspace-id',
  logicFunctionId: 'logic-function-id',
};

export type EgressProxyTestContext = {
  proxyServer: Server;
  proxyPort: number;
  upstreamPort: number;
  upstreamReceivedData: Buffer[];
  logEvents: EgressProxyLogEvent[];
  signToken: (claims?: Partial<EgressProxyTokenClaims>) => Promise<string>;
  sendConnect: (request: {
    host?: string;
    port?: number;
    token: string | null;
  }) => Promise<{
    statusCode: number;
    responseLines: string[];
    socket: Socket;
  }>;
};

export const sendClientHelloUntilClosed = async ({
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

// Every *.test host resolves to 127.0.0.1, where an upstream server records what the proxy forwards.
export const startEgressProxy = async ({
  isUpstreamKeptOpen = false,
  idleTimeoutMs = 60_000,
  isAllowedAddress = (address) => address === '127.0.0.1',
}: {
  isUpstreamKeptOpen?: boolean;
  idleTimeoutMs?: number;
  isAllowedAddress?: (address: string) => boolean;
} = {}): Promise<EgressProxyTestContext> => {
  const upstreamReceivedData: Buffer[] = [];
  const logEvents: EgressProxyLogEvent[] = [];

  const upstreamServer = createServer((socket) => {
    socket.on('error', () => socket.destroy());
    socket.on('data', (data) => {
      upstreamReceivedData.push(data);

      if (!isUpstreamKeptOpen) {
        socket.destroy();
      }
    });
  });
  const upstreamPort = await listenOnRandomPort(upstreamServer);

  const { privateKey, publicKey } = await crypto.subtle.generateKey(
    'Ed25519',
    false,
    ['sign', 'verify'],
  );
  const proxyServer = createEgressProxyServer({
    tokenPublicKeys: [publicKey],
    idleTimeoutMs,
    lookupAddresses: async (hostname) =>
      hostname.endsWith('.test') ? ['127.0.0.1'] : [],
    isAllowedAddress,
    log: (logEvent) => logEvents.push(logEvent),
  });
  const proxyPort = await listenOnRandomPort(proxyServer);

  onTestFinished(() => {
    proxyServer.close();
    upstreamServer.close();
  });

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

  const sendConnect: EgressProxyTestContext['sendConnect'] = async ({
    host = ALLOWED_HOST,
    port = upstreamPort,
    token,
  }) => {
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
    const responseLines = response.toString().split('\r\n');

    return {
      statusCode: Number(responseLines[0].split(' ')[1]),
      responseLines,
      socket,
    };
  };

  return {
    proxyServer,
    proxyPort,
    upstreamPort,
    upstreamReceivedData,
    logEvents,
    signToken,
    sendConnect,
  };
};
