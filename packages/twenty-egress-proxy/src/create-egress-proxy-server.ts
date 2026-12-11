import { createServer, type Server } from 'node:http';

import { forwardEgressRequest } from './forward-egress-request';
import {
  type EgressProxyOptions,
  openEgressTunnel,
} from './open-egress-tunnel';
import { buildRefusalResponse } from './utils/build-refusal-response';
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
  let openConnectionCount = 0;

  // Counts the connection being handled, so /health turns 503 exactly when a CONNECT would.
  const isPastSoftCap = () => openConnectionCount > maxConnections;

  const server = createServer(
    { maxHeaderSize: MAX_HEADER_SIZE_BYTES },
    (request, response) => {
      if (request.url === '/health') {
        // Lets the load balancer send new connections to other replicas while this one is full or draining.
        response
          .writeHead(server.listening && !isPastSoftCap() ? 200 : 503)
          .end();

        return;
      }

      if (request.url?.startsWith('/') !== false) {
        response.writeHead(403).end();

        return;
      }

      forwardEgressRequest({
        options,
        workspaceTunnelLimiter,
        isPastSoftCap,
        request,
        response,
      }).catch(() => {
        response.destroy();
        options.log({
          event: 'refused',
          reason: 'internal-error',
          target: null,
          workspaceId: null,
          logicFunctionId: null,
        });
      });
    },
  )
    .on('connection', (socket) => {
      openConnectionCount++;
      socket.once('close', () => {
        openConnectionCount--;
      });
    })
    .on('connect', (request, clientSocket, head) => {
      // Past the soft cap the proxy still answers, so callers get a 503 instead of a reset.
      if (isPastSoftCap()) {
        clientSocket.on('error', () => clientSocket.destroy());
        clientSocket.end(buildRefusalResponse(503));
        options.log({
          event: 'refused',
          reason: 'too-many-connections',
          target: request.url ?? null,
          workspaceId: null,
          logicFunctionId: null,
        });

        return;
      }

      // Read here so the closure below doesn't keep the whole request alive while the tunnel is open.
      const target = request.url;

      // An unhandled rejection would stop the process and every other tunnel with it.
      openEgressTunnel({
        options,
        workspaceTunnelLimiter,
        target,
        proxyAuthorization: request.headers['proxy-authorization'],
        clientSocket,
        head,
      }).catch(() => {
        clientSocket.destroy();
        options.log({
          event: 'refused',
          reason: 'internal-error',
          target: target ?? null,
          workspaceId: null,
          logicFunctionId: null,
        });
      });
    });

  // The hard cap leaves room for the 503s: past it, Node closes connections before reading them, so memory stays bounded.
  server.maxConnections = maxConnections + Math.ceil(maxConnections / 10);
  server.on('drop', () =>
    options.log({
      event: 'refused',
      reason: 'connection-dropped',
      target: null,
      workspaceId: null,
      logicFunctionId: null,
    }),
  );

  return server;
};
