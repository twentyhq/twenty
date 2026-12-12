import { Buffer } from 'buffer';
import http from 'http';
import net from 'net';

const MAX_HEADER_SIZE_BYTES = 64 * 1_024;
const DEFAULT_HTTP_PORT = 80;

const BAD_GATEWAY_RESPONSE =
  'HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n';
const CONNECTION_ESTABLISHED_RESPONSE =
  'HTTP/1.1 200 Connection Established\r\n\r\n';
const PROXY_FULL_STATUS_CODE = 503;
const MAX_PROXY_CONNECT_ATTEMPTS = 2;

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

const buildConnectRequest = ({ request, upstreamProxy }) => {
  const headers = removeHeaders(
    request.rawHeaders,
    PROXY_AUTHORIZATION_HEADER_NAMES,
  );
  const headerLines = [];

  for (let index = 0; index < headers.length; index += 2) {
    headerLines.push(`${headers[index]}: ${headers[index + 1]}`);
  }

  return [
    `CONNECT ${request.url} HTTP/1.1`,
    ...headerLines,
    `Proxy-Authorization: ${upstreamProxy.authorization}`,
    '',
    '',
  ].join('\r\n');
};

const getStatusCode = (responseHead) =>
  Number(responseHead.toString('latin1').split(' ', 2)[1]);

// Calls back with every byte received up to the end of the proxy's response head, or null if there is none.
const readProxyResponseHead = (socket, onResponseHead) => {
  let received = Buffer.alloc(0);

  const finish = (responseHead) => {
    socket.pause();
    socket.off('data', onData);
    socket.off('close', onClose);
    onResponseHead(responseHead);
  };
  const onData = (chunk) => {
    received = Buffer.concat([received, chunk]);

    if (received.includes('\r\n\r\n')) {
      finish(received);
    } else if (received.length > MAX_HEADER_SIZE_BYTES) {
      finish(null);
    }
  };
  const onClose = () => finish(null);

  socket.on('data', onData);
  socket.on('close', onClose);
};

const relayConnect = ({ request, clientSocket, head, upstreamProxy }) => {
  let upstreamSocket;
  let isEstablished = false;

  clientSocket.on('error', () => clientSocket.destroy());
  clientSocket.on('close', () => upstreamSocket?.destroy());

  const isClientAnswered = () =>
    clientSocket.destroyed || clientSocket.writableEnded;

  const establish = (upstreamResponse) => {
    isEstablished = true;

    upstreamSocket.on('close', (hadError) => {
      if (hadError) {
        clientSocket.destroy();
      } else {
        clientSocket.end();
      }
    });
    clientSocket.write(upstreamResponse);
    clientSocket.pipe(upstreamSocket);
    upstreamSocket.pipe(clientSocket);
  };

  const connect = (attempt) => {
    let socket;

    try {
      socket = net.connect(upstreamProxy ?? parseAuthority(request.url));
    } catch {
      clientSocket.end(BAD_GATEWAY_RESPONSE);

      return;
    }

    upstreamSocket = socket;

    socket.on('error', () => {
      if (socket !== upstreamSocket || isClientAnswered()) {
        return;
      }

      if (isEstablished) {
        clientSocket.destroy();
      } else {
        clientSocket.end(BAD_GATEWAY_RESPONSE);
      }
    });

    socket.on('connect', () => {
      if (!upstreamProxy) {
        if (head.length > 0) {
          socket.write(head);
        }

        establish(CONNECTION_ESTABLISHED_RESPONSE);

        return;
      }

      socket.write(buildConnectRequest({ request, upstreamProxy }));

      if (head.length > 0) {
        socket.write(head);
      }

      readProxyResponseHead(socket, (upstreamResponse) => {
        if (socket !== upstreamSocket || isClientAnswered()) {
          return;
        }

        if (upstreamResponse === null) {
          socket.destroy();
          clientSocket.end(BAD_GATEWAY_RESPONSE);

          return;
        }

        // A full proxy instance refuses with 503, and a new connection can land on one with room.
        if (
          getStatusCode(upstreamResponse) === PROXY_FULL_STATUS_CODE &&
          attempt < MAX_PROXY_CONNECT_ATTEMPTS
        ) {
          socket.destroy();
          connect(attempt + 1);

          return;
        }

        establish(upstreamResponse);
      });
    });
  };

  connect(1);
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
  upstreamRequest.on('error', () => {
    if (response.headersSent) {
      response.destroy();
    } else {
      response.writeHead(502, { Connection: 'close' }).end();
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
