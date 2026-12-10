import { type Socket } from 'node:net';
import { type Duplex } from 'node:stream';
import { finished, pipeline } from 'node:stream/promises';

import { type EgressProxyCloseReason } from '../types/egress-proxy-log-event.type';

// Resolves once both sockets are closed, with the reason the tunnel ended.
export const relayTunnel = async ({
  clientSocket,
  upstreamSocket,
  clientHello,
  idleTimeoutMs,
  tokenExpiresAtMs,
}: {
  clientSocket: Duplex;
  upstreamSocket: Socket;
  clientHello: Buffer;
  idleTimeoutMs: number;
  tokenExpiresAtMs: number;
}): Promise<EgressProxyCloseReason> => {
  let closeReason: EgressProxyCloseReason = 'ended';

  const closeTunnel = (reason: EgressProxyCloseReason) => {
    closeReason = reason;
    clientSocket.destroy();
  };

  upstreamSocket.write(clientHello);
  // Not a pipeline: it would destroy the client once the upstream closes, dropping bytes still queued for it.
  clientSocket.pipe(upstreamSocket);

  // The token is only checked at CONNECT, so a tunnel kept open must not outlive it.
  const tokenExpiryTimeout = setTimeout(
    () => closeTunnel('token-expired'),
    tokenExpiresAtMs - Date.now(),
  );
  let clientDrainTimeout: NodeJS.Timeout | undefined;

  // A closed upstream takes its idle timer with it, so a client that stops reading gets its own deadline.
  const startClientDrainTimeout = () => {
    clientDrainTimeout = setTimeout(() => closeTunnel('idle'), idleTimeoutMs);
  };

  upstreamSocket.setTimeout(idleTimeoutMs, () => closeTunnel('idle'));
  upstreamSocket.once('close', startClientDrainTimeout);

  try {
    // Ends rather than destroys the client after the upstream ends, so bytes queued for a slow one still go out.
    await pipeline(upstreamSocket, clientSocket);
    await finished(clientSocket);
  } catch {
    // A reset or a side closing early ends the tunnel like a normal close.
  } finally {
    upstreamSocket.off('close', startClientDrainTimeout);
    clearTimeout(tokenExpiryTimeout);
    clearTimeout(clientDrainTimeout);
    clientSocket.destroy();
    upstreamSocket.destroy();
  }

  return closeReason;
};
