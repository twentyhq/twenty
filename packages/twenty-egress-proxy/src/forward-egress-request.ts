import {
  type IncomingMessage,
  request as sendUpstreamRequest,
  type ServerResponse,
} from 'node:http';

import {
  type EgressProxyTokenClaims,
  verifyEgressProxyToken,
} from 'twenty-shared/logic-function';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type EgressProxyOptions } from './open-egress-tunnel';
import { type EgressProxyRefusalReason } from './types/egress-proxy-log-event.type';
import { buildRefusalHeaders } from './utils/build-refusal-headers';
import { connectUpstream } from './utils/connect-upstream';
import { type WorkspaceTunnelLimiter } from './utils/create-workspace-tunnel-limiter';
import { formatInternalTarget } from './utils/format-internal-target';
import { getProxyAuthorizationToken } from './utils/get-proxy-authorization-token';
import { isOutboundHostAllowed } from './utils/is-outbound-host-allowed';
import { normalizeOutboundHost } from './utils/normalize-outbound-host';
import { parseForwardTarget } from './utils/parse-forward-target';
import { removeHeaders } from './utils/remove-headers';

const HOP_BY_HOP_HEADER_NAMES = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'proxy-connection',
  'upgrade',
]);

const REQUEST_HEADER_NAMES_NOT_FORWARDED = new Set([
  ...HOP_BY_HOP_HEADER_NAMES,
  'host',
]);

// Unlike a tunnel, no TLS server name check: the proxy parses the request itself, so it knows it is HTTP.
export const forwardEgressRequest = async ({
  options,
  workspaceTunnelLimiter,
  isPastSoftCap,
  request,
  response,
}: {
  options: EgressProxyOptions;
  workspaceTunnelLimiter: WorkspaceTunnelLimiter;
  isPastSoftCap: () => boolean;
  request: IncomingMessage;
  response: ServerResponse;
}): Promise<void> => {
  const startedAt = Date.now();
  const forwardTarget = parseForwardTarget(request.url);
  let claims: EgressProxyTokenClaims | null = null;
  let releaseWorkspaceRequest: (() => void) | null = null;

  const refuse = ({
    reason,
    statusCode,
  }: {
    reason: EgressProxyRefusalReason;
    statusCode: number;
  }) => {
    releaseWorkspaceRequest?.();
    options.log({
      event: 'refused',
      reason,
      target: isDefined(forwardTarget)
        ? `${forwardTarget.host}:${forwardTarget.port}`
        : null,
      workspaceId: claims?.workspaceId ?? null,
      logicFunctionId: claims?.logicFunctionId ?? null,
    });
    response.sendDate = false;
    response.writeHead(statusCode, buildRefusalHeaders(statusCode)).end();
  };

  if (isPastSoftCap()) {
    return refuse({ reason: 'too-many-connections', statusCode: 503 });
  }

  const token = getProxyAuthorizationToken(
    request.headers['proxy-authorization'],
  );

  claims = isDefined(token)
    ? await verifyEgressProxyToken({
        token,
        publicKeys: options.tokenPublicKeys,
        nowInSeconds: Math.floor(Date.now() / 1_000),
      })
    : null;

  if (!isDefined(claims)) {
    return refuse({ reason: 'invalid-token', statusCode: 407 });
  }

  releaseWorkspaceRequest = workspaceTunnelLimiter.reserve(claims.workspaceId);

  if (!isDefined(releaseWorkspaceRequest)) {
    return refuse({ reason: 'too-many-tunnels', statusCode: 429 });
  }

  if (request.socket.destroyed) {
    releaseWorkspaceRequest();

    return;
  }

  response.once('close', releaseWorkspaceRequest);

  if (!isDefined(forwardTarget)) {
    return refuse({ reason: 'invalid-target', statusCode: 400 });
  }

  if (
    !isOutboundHostAllowed({
      host: forwardTarget.host,
      allowedOutboundHosts: claims.allowedOutboundHosts,
    })
  ) {
    return refuse({ reason: 'host-not-allowed', statusCode: 403 });
  }

  const hostname = normalizeOutboundHost(forwardTarget.host);
  const addresses = await options.lookupAddresses(hostname).catch(() => null);

  if (!isNonEmptyArray(addresses)) {
    return refuse({ reason: 'dns-failure', statusCode: 502 });
  }

  const isInternalTarget = options.internalTargets.includes(
    formatInternalTarget({ hostname, port: forwardTarget.port }),
  );

  if (!isInternalTarget && !addresses.every(options.isAllowedAddress)) {
    return refuse({ reason: 'address-not-allowed', statusCode: 403 });
  }

  const upstream = await connectUpstream({
    addresses,
    port: forwardTarget.port,
  });

  if (!isDefined(upstream)) {
    return refuse({ reason: 'upstream-unreachable', statusCode: 502 });
  }

  const { socket: upstreamSocket, address } = upstream;

  if (request.socket.destroyed) {
    upstreamSocket.destroy();

    return;
  }

  const upstreamRequest = sendUpstreamRequest({
    createConnection: () => upstreamSocket,
    method: request.method,
    path: forwardTarget.path,
    headers: [
      'Host',
      forwardTarget.authority,
      ...removeHeaders({
        rawHeaders: request.rawHeaders,
        names: REQUEST_HEADER_NAMES_NOT_FORWARDED,
      }),
      'Connection',
      'close',
    ],
  });

  // The token is checked per request, so a request kept open must not outlive it.
  const tokenExpiryTimeout = setTimeout(
    () => response.destroy(),
    claims.exp * 1_000 - Date.now(),
  );
  const { workspaceId, logicFunctionId } = claims;

  response.once('close', () => {
    clearTimeout(tokenExpiryTimeout);
    upstreamRequest.destroy();
    upstreamSocket.destroy();
    options.log({
      event: 'forwarded',
      workspaceId,
      logicFunctionId,
      host: hostname,
      port: forwardTarget.port,
      address,
      method: request.method ?? '',
      statusCode: response.headersSent ? response.statusCode : null,
      bytesSent: upstreamSocket.bytesWritten,
      bytesReceived: upstreamSocket.bytesRead,
      durationMs: Date.now() - startedAt,
    });
  });

  upstreamRequest.setTimeout(options.idleTimeoutMs, () =>
    upstreamRequest.destroy(),
  );
  upstreamRequest.on('response', (upstreamResponse) => {
    response.writeHead(
      upstreamResponse.statusCode ?? 502,
      upstreamResponse.statusMessage,
      removeHeaders({
        rawHeaders: upstreamResponse.rawHeaders,
        names: HOP_BY_HOP_HEADER_NAMES,
      }),
    );
    upstreamResponse.once('close', () => {
      if (!upstreamResponse.complete) {
        response.destroy();
      }
    });
    upstreamResponse.pipe(response);
  });
  upstreamRequest.on('error', () => {
    if (response.headersSent) {
      response.destroy();

      return;
    }

    response.sendDate = false;
    response.writeHead(502, buildRefusalHeaders(502)).end();
  });
  request.pipe(upstreamRequest);
};
