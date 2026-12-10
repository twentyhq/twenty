import { type Duplex } from 'node:stream';

import { type EgressProxyTokenClaims } from 'twenty-shared/logic-function';

import { connectCheckedUpstream } from './connect-checked-upstream';
import {
  type EgressProxyCloseReason,
  type EgressProxyLogEvent,
  type EgressProxyRefusalReason,
} from './types/egress-proxy-log-event.type';
import { buildRefusalResponse } from './utils/build-refusal-response';
import { type WorkspaceTunnelLimiter } from './utils/create-workspace-tunnel-limiter';
import { isServerNameAllowed } from './utils/is-server-name-allowed';
import { parseConnectTarget } from './utils/parse-connect-target';
import { readClientHello } from './utils/read-client-hello';

export type EgressProxyOptions = {
  tokenPublicKeys: CryptoKey[];
  idleTimeoutMs: number;
  lookupAddresses: (hostname: string) => Promise<string[]>;
  isAllowedAddress: (address: string) => boolean;
  internalTargets: string[];
  log: (logEvent: EgressProxyLogEvent) => void;
};

export const openEgressTunnel = async ({
  options,
  workspaceTunnelLimiter,
  target,
  proxyAuthorization,
  clientSocket,
  head,
}: {
  options: EgressProxyOptions;
  workspaceTunnelLimiter: WorkspaceTunnelLimiter;
  target: string | undefined;
  proxyAuthorization: string | undefined;
  clientSocket: Duplex;
  head: Buffer;
}): Promise<void> => {
  const startedAt = Date.now();

  clientSocket.on('error', () => clientSocket.destroy());

  const logRefusal = ({
    reason,
    claims,
  }: {
    reason: EgressProxyRefusalReason;
    claims: EgressProxyTokenClaims | null;
  }) =>
    options.log({
      event: 'refused',
      reason,
      target: target ?? null,
      workspaceId: claims?.workspaceId ?? null,
      logicFunctionId: claims?.logicFunctionId ?? null,
    });

  const checkedUpstream = await connectCheckedUpstream({
    options,
    workspaceTunnelLimiter,
    proxyAuthorization,
    target: parseConnectTarget(target),
    // Before the tunnel opens, a client that ended its side can't finish a TLS handshake, so it has left.
    isClientGone: () => clientSocket.destroyed || clientSocket.readableEnded,
    onClientClose: (listener) => clientSocket.once('close', listener),
  });

  if (checkedUpstream.status === 'client-gone') {
    // A client that only ended its side keeps its socket open until the proxy closes it.
    clientSocket.destroy();

    return;
  }

  if (checkedUpstream.status === 'refused') {
    logRefusal(checkedUpstream);
    clientSocket.end(buildRefusalResponse(checkedUpstream.statusCode));

    return;
  }

  const {
    claims,
    target: connectTarget,
    hostname,
    upstreamSocket,
    address,
    releaseWorkspaceTunnel,
  } = checkedUpstream;

  // From here on, whatever ends the client also ends the upstream connection, an unexpected error included.
  clientSocket.once('close', () => upstreamSocket.destroy());

  clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');

  // Any port is allowed, so this check is what keeps tunnels to TLS: other protocols carry no server name to check.
  const clientHello = await readClientHello({ clientSocket, head });

  // A client that left during the upstream connect closed before the listener above existed.
  if (clientHello.status === 'client-gone') {
    clientSocket.destroy();
    upstreamSocket.destroy();

    return;
  }

  if (
    clientHello.status === 'invalid' ||
    !isServerNameAllowed({ serverName: clientHello.serverName, hostname })
  ) {
    releaseWorkspaceTunnel();
    logRefusal({ reason: 'server-name-mismatch', claims });
    clientSocket.destroy();

    return;
  }

  const tunnel = {
    workspaceId: claims.workspaceId,
    logicFunctionId: claims.logicFunctionId,
    host: hostname,
    port: connectTarget.port,
    address,
  };

  options.log({ event: 'opened', ...tunnel });

  let isClosed = false;

  const close = (closeReason: EgressProxyCloseReason) => {
    if (isClosed) {
      return;
    }

    isClosed = true;
    clearTimeout(tokenExpiryTimeout);
    clearTimeout(clientDrainTimeout);
    clientSocket.destroy();
    upstreamSocket.destroy();
    options.log({
      event: 'closed',
      ...tunnel,
      closeReason,
      bytesSent: upstreamSocket.bytesWritten,
      bytesReceived: upstreamSocket.bytesRead,
      durationMs: Date.now() - startedAt,
    });
  };

  // The token is only checked at CONNECT, so a tunnel kept open must not outlive it.
  const tokenExpiryTimeout = setTimeout(
    () => close('token-expired'),
    claims.exp * 1_000 - Date.now(),
  );

  let clientDrainTimeout: NodeJS.Timeout | undefined;

  upstreamSocket.setTimeout(options.idleTimeoutMs, () => close('idle'));
  clientSocket.on('close', () => close('ended'));
  upstreamSocket.on('close', (hadError) => {
    if (hadError) {
      close('ended');

      return;
    }

    // Ends rather than destroys the client, so response bytes still queued for a slow one go out first.
    clientSocket.end();
    clientDrainTimeout = setTimeout(() => close('idle'), options.idleTimeoutMs);
  });
  upstreamSocket.write(clientHello.data);
  clientSocket.pipe(upstreamSocket);
  upstreamSocket.pipe(clientSocket);
};
