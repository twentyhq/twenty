import { createServer, type Server } from 'node:http';

import {
  type EgressProxyOptions,
  openEgressTunnel,
} from './open-egress-tunnel';
import { createWorkspaceTunnelLimiter } from './utils/create-workspace-tunnel-limiter';

// The token carries the app's host list and rides base64-encoded twice, which can pass Node's 16 KB default.
const MAX_HEADER_SIZE_BYTES = 64 * 1_024;

export const createEgressProxyServer = ({
  maxConnections,
  maxTunnelsPerWorkspace,
  ...options
}: EgressProxyOptions & {
  maxConnections: number;
  maxTunnelsPerWorkspace: number;
}): Server => {
  const workspaceTunnelLimiter = createWorkspaceTunnelLimiter(
    maxTunnelsPerWorkspace,
  );
  const server = createServer(
    { maxHeaderSize: MAX_HEADER_SIZE_BYTES },
    (request, response) => {
      response.writeHead(request.url === '/health' ? 200 : 403).end();
    },
  ).on('connect', (request, clientSocket, head) => {
    // An unhandled rejection would stop the process and every other tunnel with it.
    openEgressTunnel({
      options,
      workspaceTunnelLimiter,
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

  // Node closes connections past the cap itself, before any request is read, so the replica can't run out of memory.
  server.maxConnections = maxConnections;
  server.on('drop', () =>
    options.log({
      event: 'refused',
      reason: 'too-many-connections',
      target: null,
      workspaceId: null,
      logicFunctionId: null,
    }),
  );

  return server;
};
