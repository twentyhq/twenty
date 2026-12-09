import { createServer, type Server } from 'node:http';

import {
  type EgressProxyOptions,
  openEgressTunnel,
} from './open-egress-tunnel';

// The token carries the app's host list and rides base64-encoded twice, which can pass Node's 16 KB default.
const MAX_HEADER_SIZE_BYTES = 64 * 1_024;

export const createEgressProxyServer = (options: EgressProxyOptions): Server =>
  createServer(
    { maxHeaderSize: MAX_HEADER_SIZE_BYTES },
    (request, response) => {
      response.writeHead(request.url === '/health' ? 200 : 403).end();
    },
  ).on('connect', (request, clientSocket, head) => {
    // An unhandled rejection would stop the process and every other tunnel with it.
    openEgressTunnel({
      options,
      target: request.url,
      proxyAuthorization: request.headers['proxy-authorization'],
      clientSocket,
      head,
    }).catch(() => {
      clientSocket.destroy();
      options.log({
        event: 'refused',
        reason: 'internal-error',
        target: request.url ?? null,
        workspaceId: null,
        logicFunctionId: null,
      });
    });
  });
