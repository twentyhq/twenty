import {
  type IncomingMessage,
  request as sendUpstreamRequest,
  type ServerResponse,
  STATUS_CODES,
} from 'node:http';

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

  const { claims, target, hostname, upstreamSocket, address } = checkedUpstream;

  if (request.socket.destroyed) {
    upstreamSocket.destroy();

    return;
  }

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
      port: target.port,
      address,
      method: request.method ?? '',
      statusCode: response.headersSent ? response.statusCode : null,
      bytesSent: upstreamSocket.bytesWritten,
      bytesReceived: upstreamSocket.bytesRead,
      durationMs: Date.now() - startedAt,
    });
  });

  const respondBadGateway = () => {
    if (response.headersSent) {
      response.destroy();

      return;
    }

    response.sendDate = false;
    // The reason is passed again: a refused writeHead can leave the upstream's own behind.
    response.writeHead(502, STATUS_CODES[502], buildRefusalHeaders(502)).end();
  };

  upstreamRequest.setTimeout(options.idleTimeoutMs, () =>
    upstreamRequest.destroy(),
  );
  upstreamRequest.on('response', (upstreamResponse) => {
    // Node's client accepts some status lines its server refuses to send, and a throw here would stop the process.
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
      respondBadGateway();

      return;
    }

    upstreamResponse.once('close', () => {
      if (!upstreamResponse.complete) {
        response.destroy();
      }
    });
    upstreamResponse.pipe(response);
  });
  upstreamRequest.on('error', respondBadGateway);
  request.pipe(upstreamRequest);
};
