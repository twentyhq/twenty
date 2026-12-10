import { once } from 'node:events';
import {
  type ClientRequest,
  type IncomingMessage,
  request as sendUpstreamRequest,
  type ServerResponse,
  STATUS_CODES,
} from 'node:http';
import { pipeline } from 'node:stream/promises';

import { type EgressProxyTokenClaims } from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';

import { connectCheckedUpstream } from './connect-checked-upstream';
import { type EgressProxyOptions } from './open-egress-tunnel';
import { type EgressProxyRefusalReason } from './types/egress-proxy-log-event.type';
import { buildRefusalHeaders } from './utils/build-refusal-headers';
import { type WorkspaceTunnelLimiter } from './utils/create-workspace-tunnel-limiter';
import { getConnectionHeaderNames } from './utils/get-connection-header-names';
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

const SWITCHING_PROTOCOLS_STATUS_CODE = 101;

// Node closes a request whose response it reads as an upgrade without emitting 'response' or 'error'.
const waitForUpstreamResponse = (
  upstreamRequest: ClientRequest,
): Promise<IncomingMessage | null> =>
  Promise.race([
    once(upstreamRequest, 'response').then(
      ([upstreamResponse]: IncomingMessage[]) => upstreamResponse,
    ),
    once(upstreamRequest, 'close').then(() => null),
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

  const refuse = ({
    reason,
    statusCode,
    claims,
  }: {
    reason: EgressProxyRefusalReason;
    statusCode: number;
    claims: EgressProxyTokenClaims | null;
  }) => {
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
    return refuse({
      reason: 'too-many-connections',
      statusCode: 503,
      claims: null,
    });
  }

  const checkedUpstream = await connectCheckedUpstream({
    options,
    workspaceTunnelLimiter,
    proxyAuthorization: request.headers['proxy-authorization'],
    target: forwardTarget,
    isClientGone: () => request.socket.destroyed,
    onClientClose: (listener) => response.once('close', listener),
  });

  if (checkedUpstream.status === 'client-gone') {
    return;
  }

  if (checkedUpstream.status === 'refused') {
    return refuse(checkedUpstream);
  }

  const {
    claims,
    target,
    hostname,
    upstreamSocket,
    address,
    releaseWorkspaceTunnel,
  } = checkedUpstream;

  if (request.socket.destroyed) {
    upstreamSocket.destroy();

    return;
  }

  // The token is checked per request, so a request kept open must not outlive it.
  const tokenExpiryTimeout = setTimeout(
    () => response.destroy(),
    claims.exp * 1_000 - Date.now(),
  );

  const respondBadGateway = () => {
    if (response.headersSent || response.destroyed) {
      response.destroy();

      return;
    }

    response.sendDate = false;
    // The reason is passed again: a refused writeHead can leave the upstream's own behind.
    response.writeHead(502, STATUS_CODES[502], buildRefusalHeaders(502)).end();
  };

  try {
    const upstreamRequest = sendUpstreamRequest({
      createConnection: () => upstreamSocket,
      method: request.method,
      path: target.path,
      headers: [
        'Host',
        target.authority,
        ...removeHeaders({
          rawHeaders: request.rawHeaders,
          names: new Set([
            ...REQUEST_HEADER_NAMES_NOT_FORWARDED,
            ...getConnectionHeaderNames(request.rawHeaders),
          ]),
        }),
        'Connection',
        'close',
      ],
    });

    upstreamRequest.setTimeout(options.idleTimeoutMs, () =>
      upstreamRequest.destroy(),
    );
    response.once('close', () => upstreamRequest.destroy());
    // A failed request body also ends the wait for the response below, which answers the client.
    pipeline(request, upstreamRequest).catch(() => undefined);

    const upstreamResponse = await waitForUpstreamResponse(
      upstreamRequest,
    ).catch(() => null);

    // The proxy never forwards an Upgrade header, so a 101 can only be a broken upstream.
    if (
      !isDefined(upstreamResponse) ||
      upstreamResponse.statusCode === SWITCHING_PROTOCOLS_STATUS_CODE
    ) {
      return respondBadGateway();
    }

    // Node's client accepts some status lines its server refuses to send.
    try {
      response.writeHead(
        upstreamResponse.statusCode ?? 502,
        upstreamResponse.statusMessage,
        removeHeaders({
          rawHeaders: upstreamResponse.rawHeaders,
          names: new Set([
            ...HOP_BY_HOP_HEADER_NAMES,
            ...getConnectionHeaderNames(upstreamResponse.rawHeaders),
          ]),
        }),
      );
    } catch {
      return respondBadGateway();
    }

    // On failure pipeline has destroyed both sides, so a cut-short upstream reaches the client as a closed connection.
    await pipeline(upstreamResponse, response).catch(() => undefined);
  } finally {
    clearTimeout(tokenExpiryTimeout);
    upstreamSocket.destroy();
    releaseWorkspaceTunnel();
    options.log({
      event: 'forwarded',
      workspaceId: claims.workspaceId,
      logicFunctionId: claims.logicFunctionId,
      host: hostname,
      port: target.port,
      address,
      method: request.method ?? '',
      statusCode: response.headersSent ? response.statusCode : null,
      bytesSent: upstreamSocket.bytesWritten,
      bytesReceived: upstreamSocket.bytesRead,
      durationMs: Date.now() - startedAt,
    });
  }
};
