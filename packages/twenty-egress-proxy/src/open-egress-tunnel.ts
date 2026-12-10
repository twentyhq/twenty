import { type Duplex } from 'node:stream';

import { verifyEgressProxyToken } from 'twenty-shared/logic-function';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import {
  type EgressProxyCloseReason,
  type EgressProxyLogEvent,
  type EgressProxyRefusalReason,
} from './types/egress-proxy-log-event.type';
import { buildRefusalResponse } from './utils/build-refusal-response';
import { connectUpstream } from './utils/connect-upstream';
import { type WorkspaceTunnelLimiter } from './utils/create-workspace-tunnel-limiter';
import { formatInternalTarget } from './utils/format-internal-target';
import { getProxyAuthorizationToken } from './utils/get-proxy-authorization-token';
import { isOutboundHostAllowed } from './utils/is-outbound-host-allowed';
import { isServerNameAllowed } from './utils/is-server-name-allowed';
import { normalizeOutboundHost } from './utils/normalize-outbound-host';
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

  const token = getProxyAuthorizationToken(proxyAuthorization);
  const claims = isDefined(token)
    ? await verifyEgressProxyToken({
        token,
        publicKeys: options.tokenPublicKeys,
        nowInSeconds: Math.floor(Date.now() / 1_000),
      })
    : null;

  let releaseWorkspaceTunnel: (() => void) | null = null;

  const refuse = ({
    reason,
    statusCode,
  }: {
    reason: EgressProxyRefusalReason;
    statusCode: number | null;
  }) => {
    releaseWorkspaceTunnel?.();
    options.log({
      event: 'refused',
      reason,
      target: target ?? null,
      workspaceId: claims?.workspaceId ?? null,
      logicFunctionId: claims?.logicFunctionId ?? null,
    });

    if (isDefined(statusCode)) {
      clientSocket.end(buildRefusalResponse(statusCode));
    } else {
      clientSocket.destroy();
    }
  };

  if (!isDefined(claims)) {
    return refuse({ reason: 'invalid-token', statusCode: 407 });
  }

  // Reserved before DNS, so a workspace's CONNECTs waiting on a slow lookup count against its own cap.
  releaseWorkspaceTunnel = workspaceTunnelLimiter.reserve(claims.workspaceId);

  if (!isDefined(releaseWorkspaceTunnel)) {
    return refuse({ reason: 'too-many-tunnels', statusCode: 429 });
  }

  // A client that left during the token check has already emitted 'close', so the listener below would never run.
  if (clientSocket.destroyed) {
    releaseWorkspaceTunnel();

    return;
  }

  clientSocket.once('close', releaseWorkspaceTunnel);

  const connectTarget = parseConnectTarget(target);

  if (!isDefined(connectTarget)) {
    return refuse({ reason: 'invalid-target', statusCode: 400 });
  }

  if (
    !isOutboundHostAllowed({
      host: connectTarget.host,
      allowedOutboundHosts: claims.allowedOutboundHosts,
    })
  ) {
    return refuse({ reason: 'host-not-allowed', statusCode: 403 });
  }

  const hostname = normalizeOutboundHost(connectTarget.host);
  const addresses = await options.lookupAddresses(hostname).catch(() => null);

  if (!isNonEmptyArray(addresses)) {
    return refuse({ reason: 'dns-failure', statusCode: 502 });
  }

  const isInternalTarget = options.internalTargets.includes(
    formatInternalTarget({ hostname, port: connectTarget.port }),
  );

  // Connecting to the address checked here, not a name resolved again, closes DNS rebinding.
  if (!isInternalTarget && !addresses.every(options.isAllowedAddress)) {
    return refuse({ reason: 'address-not-allowed', statusCode: 403 });
  }

  const upstream = await connectUpstream({
    addresses,
    port: connectTarget.port,
  });

  if (!isDefined(upstream)) {
    return refuse({ reason: 'upstream-unreachable', statusCode: 502 });
  }

  const { socket: upstreamSocket, address } = upstream;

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
    return refuse({ reason: 'server-name-mismatch', statusCode: null });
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
