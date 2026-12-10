import { type Socket } from 'node:net';

import {
  type EgressProxyTokenClaims,
  verifyEgressProxyToken,
} from 'twenty-shared/logic-function';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type EgressProxyOptions } from './open-egress-tunnel';
import { type EgressProxyRefusalReason } from './types/egress-proxy-log-event.type';
import { connectUpstream } from './utils/connect-upstream';
import { type WorkspaceTunnelLimiter } from './utils/create-workspace-tunnel-limiter';
import { formatInternalTarget } from './utils/format-internal-target';
import { getProxyAuthorizationToken } from './utils/get-proxy-authorization-token';
import { isOutboundHostAllowed } from './utils/is-outbound-host-allowed';
import { normalizeOutboundHost } from './utils/normalize-outbound-host';

type CheckedUpstream<TTarget> =
  | {
      status: 'refused';
      reason: EgressProxyRefusalReason;
      statusCode: number;
      claims: EgressProxyTokenClaims | null;
    }
  | { status: 'client-gone' }
  | {
      status: 'connected';
      claims: EgressProxyTokenClaims;
      target: TTarget;
      hostname: string;
      upstreamSocket: Socket;
      address: string;
      releaseWorkspaceTunnel: () => void;
    };

// The checks a CONNECT tunnel and a forwarded plain HTTP request share, so the two paths can't drift apart.
export const connectCheckedUpstream = async <
  TTarget extends { host: string; port: number },
>({
  options,
  workspaceTunnelLimiter,
  proxyAuthorization,
  target,
  isClientGone,
  onClientClose,
}: {
  options: EgressProxyOptions;
  workspaceTunnelLimiter: WorkspaceTunnelLimiter;
  proxyAuthorization: string | undefined;
  target: TTarget | null;
  isClientGone: () => boolean;
  onClientClose: (listener: () => void) => void;
}): Promise<CheckedUpstream<TTarget>> => {
  const token = getProxyAuthorizationToken(proxyAuthorization);
  const claims = isDefined(token)
    ? await verifyEgressProxyToken({
        token,
        publicKeys: options.tokenPublicKeys,
        nowInSeconds: Math.floor(Date.now() / 1_000),
      })
    : null;

  if (!isDefined(claims)) {
    return {
      status: 'refused',
      reason: 'invalid-token',
      statusCode: 407,
      claims: null,
    };
  }

  // Reserved before DNS, so a workspace's connections waiting on a slow lookup count against its own cap.
  const releaseWorkspaceTunnel = workspaceTunnelLimiter.reserve(
    claims.workspaceId,
  );

  if (!isDefined(releaseWorkspaceTunnel)) {
    return {
      status: 'refused',
      reason: 'too-many-tunnels',
      statusCode: 429,
      claims,
    };
  }

  // A client that left during the token check has already emitted 'close', so the listener below would never run.
  if (isClientGone()) {
    releaseWorkspaceTunnel();

    return { status: 'client-gone' };
  }

  onClientClose(releaseWorkspaceTunnel);

  const refuse = ({
    reason,
    statusCode,
  }: {
    reason: EgressProxyRefusalReason;
    statusCode: number;
  }): CheckedUpstream<TTarget> => {
    releaseWorkspaceTunnel();

    return { status: 'refused', reason, statusCode, claims };
  };

  if (!isDefined(target)) {
    return refuse({ reason: 'invalid-target', statusCode: 400 });
  }

  if (
    !isOutboundHostAllowed({
      host: target.host,
      allowedOutboundHosts: claims.allowedOutboundHosts,
    })
  ) {
    return refuse({ reason: 'host-not-allowed', statusCode: 403 });
  }

  const hostname = normalizeOutboundHost(target.host);
  const addresses = await options.lookupAddresses(hostname).catch(() => null);

  if (!isNonEmptyArray(addresses)) {
    return refuse({ reason: 'dns-failure', statusCode: 502 });
  }

  const isInternalTarget = options.internalTargets.includes(
    formatInternalTarget({ hostname, port: target.port }),
  );

  // Connecting to the address checked here, not a name resolved again, closes DNS rebinding.
  if (!isInternalTarget && !addresses.every(options.isAllowedAddress)) {
    return refuse({ reason: 'address-not-allowed', statusCode: 403 });
  }

  const upstream = await connectUpstream({ addresses, port: target.port });

  if (!isDefined(upstream)) {
    return refuse({ reason: 'upstream-unreachable', statusCode: 502 });
  }

  return {
    status: 'connected',
    claims,
    target,
    hostname,
    upstreamSocket: upstream.socket,
    address: upstream.address,
    releaseWorkspaceTunnel,
  };
};
