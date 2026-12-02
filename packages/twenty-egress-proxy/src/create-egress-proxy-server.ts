import { createServer, type Server } from 'node:http';

import {
  type EgressProxyOptions,
  openEgressTunnel,
} from './open-egress-tunnel';

export const createEgressProxyServer = (options: EgressProxyOptions): Server =>
  createServer((request, response) => {
    response.writeHead(request.url === '/health' ? 200 : 403).end();
  }).on('connect', (request, clientSocket, head) => {
    // An unhandled rejection would stop the process and every other tunnel with it.
    openEgressTunnel({
      options,
      target: request.url,
      proxyAuthorization: request.headers['proxy-authorization'],
      clientSocket,
      head,
    }).catch(() => clientSocket.destroy());
  });
