import { type Socket } from 'node:net';
import { type Duplex } from 'node:stream';

import { type EgressProxyCloseReason } from '../types/egress-proxy-log-event.type';

// Resolves once the client is closed, with the reason the tunnel ended.
export const relayTunnel = ({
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
}): Promise<EgressProxyCloseReason> =>
  new Promise((resolve) => {
    if (clientSocket.destroyed) {
      upstreamSocket.destroy();
      resolve('ended');

      return;
    }

    let closeReason: EgressProxyCloseReason = 'ended';
    let clientDrainTimeout: NodeJS.Timeout | undefined;

    const closeTunnel = (reason: EgressProxyCloseReason) => {
      closeReason = reason;
      clientSocket.destroy();
    };

    // The token is only checked at CONNECT, so a tunnel kept open must not outlive it.
    const tokenExpiryTimeout = setTimeout(
      () => closeTunnel('token-expired'),
      tokenExpiresAtMs - Date.now(),
    );

    const onUpstreamClose = (hadError: boolean) => {
      if (hadError) {
        clientSocket.destroy();

        return;
      }

      // Ends rather than destroys the client so queued bytes still go out, and reads its last bytes and FIN.
      clientSocket.end();
      clientSocket.resume();
      clientDrainTimeout = setTimeout(() => closeTunnel('idle'), idleTimeoutMs);
    };

    upstreamSocket.setTimeout(idleTimeoutMs, () => closeTunnel('idle'));
    upstreamSocket.once('close', onUpstreamClose);
    clientSocket.once('close', () => {
      upstreamSocket.off('close', onUpstreamClose);
      clearTimeout(tokenExpiryTimeout);
      clearTimeout(clientDrainTimeout);
      upstreamSocket.destroy();
      resolve(closeReason);
    });
    upstreamSocket.write(clientHello);
    clientSocket.pipe(upstreamSocket);
    upstreamSocket.pipe(clientSocket);
  });
