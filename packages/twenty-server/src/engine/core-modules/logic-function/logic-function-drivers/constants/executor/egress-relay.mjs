import { Buffer } from 'buffer';
import http from 'http';
import net from 'net';

import { describeErrorWithCauses } from './error-causes.mjs';

const MAX_HEADER_SIZE_BYTES = 64 * 1_024;
const MAX_STATUS_LINE_LENGTH = 200;
const DEFAULT_HTTP_PORT = 80;

const OUTBOUND_HOST_NOT_ALLOWED_ERROR_CODE = 'ERR_OUTBOUND_HOST_NOT_ALLOWED';

const FORBIDDEN_RESPONSE =
  'HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n';
const BAD_GATEWAY_RESPONSE =
  'HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n';

const PROXY_AUTHORIZATION_HEADER_NAMES = new Set(['proxy-authorization']);
const HOP_BY_HOP_HEADER_NAMES = new Set([
  'connection',
  'keep-alive',
  'proxy-authorization',
  'proxy-connection',
  'upgrade',
]);

const stripIpv6Brackets = (hostname) => hostname.replace(/^\[|\]$/g, '');

const parseUpstreamProxy = (egressProxyUrl) => {
  const url = new URL(egressProxyUrl);
  const credentials = `${decodeURIComponent(url.username)}:${decodeURIComponent(url.password)}`;

  return {
    host: stripIpv6Brackets(url.hostname),
    port: Number(url.port || 80),
    authorization: `Basic ${Buffer.from(credentials).toString('base64')}`,
  };
};

const parseAuthority = (authority) => {
  const portSeparatorIndex = authority.lastIndexOf(':');

  return {
    host: stripIpv6Brackets(authority.slice(0, portSeparatorIndex)),
    port: Number(authority.slice(portSeparatorIndex + 1)),
  };
};

const removeHeaders = (rawHeaders, names) =>
  rawHeaders.flatMap((value, index) =>
    index % 2 === 0 && !names.has(value.toLowerCase())
      ? [value, rawHeaders[index + 1]]
      : [],
  );

const getConnectionHeaderNames = (rawHeaders) =>
  rawHeaders.flatMap((value, index) =>
    index % 2 === 0 && value.toLowerCase() === 'connection'
      ? rawHeaders[index + 1]
          .split(',')
          .map((name) => name.trim().toLowerCase())
          .filter((name) => name !== '')
      : [],
  );

const removeHopByHopHeaders = (rawHeaders) =>
  removeHeaders(
    rawHeaders,
    new Set([
      ...HOP_BY_HOP_HEADER_NAMES,
      ...getConnectionHeaderNames(rawHeaders),
    ]),
  );

const isRefusedByOutboundHostGuard = (error) =>
  error?.code === OUTBOUND_HOST_NOT_ALLOWED_ERROR_CODE;

const describeProxyConnectionError = (error) =>
  typeof error?.code === 'string' ? error.code : 'connection error';

const removeNonPrintableCharacters = (text) =>
  text.replace(/[^\x20-\x7e]/g, '');

const logUnreachableTarget = ({ authority, isThroughEgressProxy, error }) =>
  // oxlint-disable-next-line no-console
  console.error(
    isThroughEgressProxy
      ? `Egress relay could not reach the egress proxy for ${authority}: ${describeProxyConnectionError(error)}`
      : `Egress relay could not reach ${authority}: ${describeErrorWithCauses(error)}`,
  );

const logProxyRefusal = ({ authority, upstreamSocket }) => {
  let received = '';

  const onData = (chunk) => {
    received += chunk.toString('latin1');

    const statusLineEnd = received.indexOf('\r\n');

    if (statusLineEnd === -1 && received.length < MAX_STATUS_LINE_LENGTH) {
      return;
    }

    upstreamSocket.off('data', onData);

    const [, statusCode, ...reasonPhrase] = removeNonPrintableCharacters(
      received.slice(
        0,
        statusLineEnd === -1
          ? MAX_STATUS_LINE_LENGTH
          : Math.min(statusLineEnd, MAX_STATUS_LINE_LENGTH),
      ),
    ).split(' ');

    if (statusCode !== '200') {
      // oxlint-disable-next-line no-console
      console.error(
        `Egress relay could not reach ${authority}: the egress proxy answered ${[statusCode, ...reasonPhrase].join(' ')}`,
      );
    }
  };

  upstreamSocket.on('data', onData);
};

const relayConnect = ({ request, clientSocket, head, upstreamProxy }) => {
  let upstreamSocket;
  let isConnected = false;

  const refuse = (error) => {
    logUnreachableTarget({
      authority: request.url,
      isThroughEgressProxy: upstreamProxy !== null,
      error,
    });
    clientSocket.end(
      isRefusedByOutboundHostGuard(error)
        ? FORBIDDEN_RESPONSE
        : BAD_GATEWAY_RESPONSE,
    );
  };

  clientSocket.on('error', () => clientSocket.destroy());

  try {
    upstreamSocket = net.connect(upstreamProxy ?? parseAuthority(request.url));
  } catch (error) {
    refuse(error);

    return;
  }

  upstreamSocket.on('error', (error) => {
    if (isConnected) {
      clientSocket.destroy();
    } else {
      refuse(error);
    }
  });
  upstreamSocket.on('close', (hadError) => {
    if (!isConnected) {
      return;
    }

    if (hadError) {
      clientSocket.destroy();
    } else {
      clientSocket.end();
    }
  });
  clientSocket.on('close', () => upstreamSocket.destroy());

  upstreamSocket.on('connect', () => {
    isConnected = true;

    if (upstreamProxy) {
      const headers = removeHeaders(
        request.rawHeaders,
        PROXY_AUTHORIZATION_HEADER_NAMES,
      );
      const headerLines = [];

      for (let index = 0; index < headers.length; index += 2) {
        headerLines.push(`${headers[index]}: ${headers[index + 1]}`);
      }

      upstreamSocket.write(
        [
          `CONNECT ${request.url} HTTP/1.1`,
          ...headerLines,
          `Proxy-Authorization: ${upstreamProxy.authorization}`,
          '',
          '',
        ].join('\r\n'),
      );
      logProxyRefusal({ authority: request.url, upstreamSocket });
    } else {
      clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    }

    if (head.length > 0) {
      upstreamSocket.write(head);
    }

    clientSocket.pipe(upstreamSocket);
    upstreamSocket.pipe(clientSocket);
  });
};

const buildUpstreamRequestOptions = ({ request, targetUrl, upstreamProxy }) => {
  const headers = removeHopByHopHeaders(request.rawHeaders);

  return upstreamProxy
    ? {
        host: upstreamProxy.host,
        port: upstreamProxy.port,
        path: request.url,
        headers: [
          ...headers,
          'Proxy-Authorization',
          upstreamProxy.authorization,
        ],
      }
    : {
        host: stripIpv6Brackets(targetUrl.hostname),
        port: Number(targetUrl.port || DEFAULT_HTTP_PORT),
        path: `${targetUrl.pathname}${targetUrl.search}`,
        headers,
      };
};

const relayRequest = ({ request, response, upstreamProxy, upstreamAgent }) => {
  const targetUrl = URL.canParse(request.url) ? new URL(request.url) : null;

  if (targetUrl?.protocol !== 'http:') {
    response.writeHead(400, { Connection: 'close' }).end();

    return;
  }

  const upstreamRequest = http.request({
    ...buildUpstreamRequestOptions({ request, targetUrl, upstreamProxy }),
    method: request.method,
    agent: upstreamAgent,
  });

  upstreamRequest.on('response', (upstreamResponse) => {
    response.writeHead(
      upstreamResponse.statusCode,
      upstreamResponse.statusMessage,
      removeHopByHopHeaders(upstreamResponse.rawHeaders),
    );
    upstreamResponse.once('close', () => {
      if (!upstreamResponse.complete) {
        response.destroy();
      }
    });
    upstreamResponse.pipe(response);
  });
  upstreamRequest.on('error', (error) => {
    if (response.destroyed) {
      return;
    }

    if (response.headersSent) {
      response.destroy();
    } else {
      logUnreachableTarget({
        authority: `${targetUrl.hostname}:${targetUrl.port || DEFAULT_HTTP_PORT}`,
        isThroughEgressProxy: upstreamProxy !== null,
        error,
      });
      response
        .writeHead(isRefusedByOutboundHostGuard(error) ? 403 : 502, {
          Connection: 'close',
        })
        .end();
    }
  });
  response.on('close', () => upstreamRequest.destroy());
  request.pipe(upstreamRequest);
};

export const startEgressRelay = async () => {
  let upstreamProxy = null;
  const openSockets = new Set();
  const upstreamAgent = new http.Agent({ keepAlive: true });

  const server = http
    .createServer(
      { maxHeaderSize: MAX_HEADER_SIZE_BYTES, requestTimeout: 0 },
      (request, response) =>
        relayRequest({ request, response, upstreamProxy, upstreamAgent }),
    )
    .on('connection', (socket) => {
      openSockets.add(socket);
      socket.once('close', () => openSockets.delete(socket));
    })
    .on('connect', (request, clientSocket, head) =>
      relayConnect({ request, clientSocket, head, upstreamProxy }),
    );

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  server.unref();

  return {
    url: `http://127.0.0.1:${server.address().port}`,
    setUpstreamProxy: (egressProxyUrl) => {
      upstreamProxy = egressProxyUrl
        ? parseUpstreamProxy(egressProxyUrl)
        : null;
    },
    // Lambda freezes the process between runs, so kept-alive sockets may be dead by the next one.
    closeConnections: async () => {
      upstreamAgent.destroy();

      if (openSockets.size === 0) {
        return;
      }

      for (const socket of openSockets) {
        socket.destroy();
      }

      await new Promise((resolve) => setTimeout(resolve, 0));
    },
  };
};
