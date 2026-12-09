import { Buffer } from 'buffer';
import net from 'net';

const HEAD_END = '\r\n\r\n';
const MAX_HEAD_BYTES = 64 * 1_024;
const HEAD_TIMEOUT_MS = 10_000;

const BAD_GATEWAY_RESPONSE =
  'HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n';
const METHOD_NOT_ALLOWED_RESPONSE =
  'HTTP/1.1 405 Method Not Allowed\r\nConnection: close\r\n\r\n';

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

const relayConnect = ({ clientSocket, headLines, rest, upstreamProxy }) => {
  const [requestLine, ...headerLines] = headLines;
  const [method, authority = ''] = requestLine.split(' ');

  if (method !== 'CONNECT') {
    clientSocket.end(METHOD_NOT_ALLOWED_RESPONSE);

    return;
  }

  let upstreamSocket;
  let isConnected = false;

  try {
    upstreamSocket = net.connect(upstreamProxy ?? parseAuthority(authority));
  } catch {
    clientSocket.end(BAD_GATEWAY_RESPONSE);

    return;
  }

  upstreamSocket.on('error', () => {
    if (isConnected) {
      clientSocket.destroy();
    } else {
      clientSocket.end(BAD_GATEWAY_RESPONSE);
    }
  });
  upstreamSocket.on('close', () => {
    if (isConnected) {
      clientSocket.destroy();
    }
  });
  clientSocket.on('close', () => upstreamSocket.destroy());

  upstreamSocket.on('connect', () => {
    isConnected = true;

    if (upstreamProxy) {
      upstreamSocket.write(
        [
          requestLine,
          ...headerLines.filter(
            (headerLine) => !/^proxy-authorization:/i.test(headerLine),
          ),
          `Proxy-Authorization: ${upstreamProxy.authorization}`,
          '',
          '',
        ].join('\r\n'),
      );
    } else {
      clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    }

    if (rest.length > 0) {
      upstreamSocket.write(rest);
    }

    clientSocket.pipe(upstreamSocket);
    upstreamSocket.pipe(clientSocket);
  });
};

// A CONNECT-only proxy on loopback that adds the current run's token, or connects directly when the run isn't proxied.
export const startEgressRelay = async () => {
  let upstreamProxy = null;
  const openClientSockets = new Set();

  const server = net.createServer((clientSocket) => {
    let head = Buffer.alloc(0);

    openClientSockets.add(clientSocket);
    clientSocket.once('close', () => openClientSockets.delete(clientSocket));
    clientSocket.on('error', () => clientSocket.destroy());
    clientSocket.setTimeout(HEAD_TIMEOUT_MS, () => clientSocket.destroy());

    const onData = (chunk) => {
      head = Buffer.concat([head, chunk]);

      const headEndIndex = head.indexOf(HEAD_END);

      if (headEndIndex === -1) {
        if (head.length > MAX_HEAD_BYTES) {
          clientSocket.destroy();
        }

        return;
      }

      clientSocket.off('data', onData);
      clientSocket.pause();
      clientSocket.setTimeout(0);
      relayConnect({
        clientSocket,
        headLines: head
          .subarray(0, headEndIndex)
          .toString('latin1')
          .split('\r\n'),
        rest: head.subarray(headEndIndex + HEAD_END.length),
        upstreamProxy,
      });
    };

    clientSocket.on('data', onData);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  server.unref();

  return {
    url: `http://127.0.0.1:${server.address().port}`,
    setUpstreamProxy: (egressProxyUrl) => {
      upstreamProxy = egressProxyUrl
        ? parseUpstreamProxy(egressProxyUrl)
        : null;
    },
    // Closing the client side also closes the upstream side, see relayConnect.
    closeTunnels: async () => {
      if (openClientSockets.size === 0) {
        return;
      }

      for (const clientSocket of openClientSockets) {
        clientSocket.destroy();
      }

      // A timer tick lets the clients see the closes, so the next run doesn't pick a dead pooled connection.
      await new Promise((resolve) => setTimeout(resolve, 0));
    },
  };
};
