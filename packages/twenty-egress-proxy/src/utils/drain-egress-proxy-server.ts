import { type Server } from 'node:http';

// Stops accepting connections and resolves once open tunnels end, or when the grace period runs out.
export const drainEgressProxyServer = ({
  server,
  gracePeriodMs,
}: {
  server: Server;
  gracePeriodMs: number;
}): Promise<void> =>
  new Promise((resolve) => {
    const gracePeriodTimeout = setTimeout(resolve, gracePeriodMs);

    server.close(() => {
      clearTimeout(gracePeriodTimeout);
      resolve();
    });
    server.closeIdleConnections();
  });
