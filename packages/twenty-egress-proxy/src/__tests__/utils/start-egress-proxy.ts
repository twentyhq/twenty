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
import { type EgressProxyOptions } from '../../open-egress-tunnel';
import { type EgressProxyLogEvent } from '../../types/egress-proxy-log-event.type';
import { formatInternalTarget } from '../../utils/format-internal-target';
import { listenOnRandomPort } from './listen-on-random-port';

export const ALLOWED_HOST = 'api.example.test';

export const RUN_IDENTITY = {
  workspaceId: 'workspace-id',
  logicFunctionId: 'logic-function-id',
};

export type EgressProxyTestContext = {
  proxyServer: Server;
  proxyPort: number;
  upstreamServer: ReturnType<typeof createServer>;
  upstreamPort: number;
  upstreamReceivedData: Buffer[];
  logEvents: EgressProxyLogEvent[];
  signToken: (claims?: Partial<EgressProxyTokenClaims>) => Promise<string>;
  holdIdleConnections: (count: number) => Promise<void>;
  sendPlainHttpRequest: (request: {
    host?: string;
    port?: number;
    method?: string;
    path?: string;
    headerLines?: string[];
    body?: string;
    token: string | null;
  }) => Promise<{ statusCode: number | null; responseLines: string[] }>;
  sendConnect: (request: {
    host?: string;
    port?: number;
    token: string | null;
  }) => Promise<{
    statusCode: number | null;
    responseLines: string[];
    socket: Socket;
  }>;
};

const buildProxyAuthorizationHeaders = (token: string | null): string[] =>
  token === null
    ? []
    : [
        `Proxy-Authorization: Basic ${Buffer.from(`twenty:${token}`).toString('base64')}`,
      ];

export const buildConnectRequest = ({
  host,
  port,
  token,
}: {
  host: string;
  port: number;
  token: string | null;
}): string =>
  [
    `CONNECT ${host}:${port} HTTP/1.1`,
    `Host: ${host}:${port}`,
    ...buildProxyAuthorizationHeaders(token),
    '',
    '',
  ].join('\r\n');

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
  internalHosts = [],
  isUpstreamKeptOpen = false,
  idleTimeoutMs = 60_000,
  isAllowedAddress = (address) => address === '127.0.0.1',
  lookupAddresses = async (hostname) =>
    hostname.endsWith('.test') ? ['127.0.0.1'] : [],
  maxConnections = 1_000,
  maxTunnelsPerWorkspace = 1_000,
  upstreamResponse,
}: {
  internalHosts?: string[];
  isUpstreamKeptOpen?: boolean;
  upstreamResponse?: Buffer;
  idleTimeoutMs?: number;
  maxConnections?: number;
  maxTunnelsPerWorkspace?: number;
  isAllowedAddress?: EgressProxyOptions['isAllowedAddress'];
  lookupAddresses?: EgressProxyOptions['lookupAddresses'];
} = {}): Promise<EgressProxyTestContext> => {
  const upstreamReceivedData: Buffer[] = [];
  const logEvents: EgressProxyLogEvent[] = [];

  const upstreamServer = createServer((socket) => {
    socket.on('error', () => socket.destroy());
    socket.on('data', (data) => {
      upstreamReceivedData.push(data);

      if (upstreamResponse !== undefined) {
        socket.end(upstreamResponse);
      } else if (!isUpstreamKeptOpen) {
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
    lookupAddresses,
    isAllowedAddress,
    internalTargets: internalHosts.map((hostname) =>
      formatInternalTarget({ hostname, port: upstreamPort }),
    ),
    maxConnections,
    maxTunnelsPerWorkspace,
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

  const holdIdleConnections = async (count: number) => {
    for (let index = 0; index < count; index++) {
      const accepted = once(proxyServer, 'connection');
      const idleConnection = connect({ host: '127.0.0.1', port: proxyPort });

      onTestFinished(() => {
        idleConnection.destroy();
      });
      await accepted;
    }
  };

  // Asks the proxy to close the connection after the response, so the whole response is read.
  const sendPlainHttpRequest: EgressProxyTestContext['sendPlainHttpRequest'] =
    async ({
      host = ALLOWED_HOST,
      port = 80,
      method = 'GET',
      path = '/',
      headerLines = [],
      body = '',
      token,
    }) => {
      const socket = connect({ host: '127.0.0.1', port: proxyPort });
      const chunks: Buffer[] = [];

      socket.on('data', (chunk: Buffer) => chunks.push(chunk));
      socket.write(
        [
          `${method} http://${host}:${port}${path} HTTP/1.1`,
          `Host: ${host}:${port}`,
          ...buildProxyAuthorizationHeaders(token),
          ...headerLines,
          'Connection: close',
          `Content-Length: ${Buffer.byteLength(body)}`,
          '',
          body,
        ].join('\r\n'),
      );
      await once(socket, 'close');

      const responseLines = Buffer.concat(chunks).toString().split('\r\n');

      return {
        statusCode:
          chunks.length > 0 ? Number(responseLines[0].split(' ')[1]) : null,
        responseLines,
      };
    };

  const sendConnect: EgressProxyTestContext['sendConnect'] = async ({
    host = ALLOWED_HOST,
    port = upstreamPort,
    token,
  }) => {
    const socket = connect({ host: '127.0.0.1', port: proxyPort });

    // A connection the proxy drops is reset on some platforms, macOS included.
    socket.on('error', () => socket.destroy());
    socket.write(buildConnectRequest({ host, port, token }));

    const response = await new Promise<Buffer | null>((resolve) => {
      socket.once('data', resolve);
      socket.once('close', () => resolve(null));
    });

    if (response === null) {
      return { statusCode: null, responseLines: [], socket };
    }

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
    upstreamServer,
    upstreamPort,
    upstreamReceivedData,
    logEvents,
    signToken,
    holdIdleConnections,
    sendPlainHttpRequest,
    sendConnect,
  };
};
