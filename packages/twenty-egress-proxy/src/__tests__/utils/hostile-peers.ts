import { once } from 'node:events';
import { connect, createServer, type Server, type Socket } from 'node:net';

import { listenOnRandomPort } from './listen-on-random-port';

// Below vitest's 5 s test timeout, so a hang fails with its own error.
const EXCHANGE_TIMEOUT_MS = 3_000;
const REQUEST_HEAD_END = '\r\n\r\n';

export type UpstreamBehavior = (socket: Socket) => void;

export type HostileUpstream = {
  port: number;
  setBehavior: (behavior: UpstreamBehavior) => void;
  close: () => void;
};

export const startHostileUpstream = async (): Promise<HostileUpstream> => {
  let behavior: UpstreamBehavior = (socket) => socket.destroy();
  const sockets = new Set<Socket>();
  const server: Server = createServer((socket) => {
    sockets.add(socket);
    socket.once('close', () => sockets.delete(socket));
    socket.on('error', () => socket.destroy());
    behavior(socket);
  });
  const port = await listenOnRandomPort(server);

  return {
    port,
    setBehavior: (nextBehavior) => {
      behavior = nextBehavior;
    },
    close: () => {
      sockets.forEach((socket) => socket.destroy());
      server.close();
    },
  };
};

export const readUntil = async (
  socket: Socket,
  marker: string | Buffer,
): Promise<Buffer> => {
  let data = Buffer.alloc(0);

  for await (const chunk of socket.iterator({ destroyOnReturn: false })) {
    data = Buffer.concat([data, chunk]);

    if (data.includes(marker)) {
      return data;
    }
  }

  return data;
};

// Lets each case write whatever bytes it wants at the point it wants.
export const afterRequestHead =
  (respond: (socket: Socket, requestHead: string) => void): UpstreamBehavior =>
  (socket) => {
    void readUntil(socket, REQUEST_HEAD_END).then((requestHead) => {
      if (!socket.destroyed) {
        respond(socket, requestHead.toString());
      }
    });
  };

export const answerThenEnd = (response: string | Buffer): UpstreamBehavior =>
  afterRequestHead((socket) => socket.end(response));

export const answerThenReset = (response: string | Buffer): UpstreamBehavior =>
  afterRequestHead((socket) =>
    socket.write(response, () => socket.resetAndDestroy()),
  );

export const echo: UpstreamBehavior = (socket) => {
  socket.pipe(socket);
};

// Returns once the ClientHello came back from the echo upstream, so the tunnel is relaying.
export const openEchoTunnel = async ({
  proxyPort,
  connectRequest,
  clientHello,
}: {
  proxyPort: number;
  connectRequest: string;
  clientHello: Buffer;
}): Promise<Socket> => {
  const socket = connect({ host: '127.0.0.1', port: proxyPort });

  socket.on('error', () => socket.destroy());
  socket.write(connectRequest);
  socket.write(clientHello);
  await readUntil(socket, clientHello);

  return socket;
};

export const relayThroughTunnel = async (
  tunnel: Socket,
  message: string,
): Promise<string> => {
  tunnel.write(message);

  return (await readUntil(tunnel, message)).toString();
};

export type Exchange = {
  received: Buffer;
  statusLine: string | null;
};

// Sends raw bytes to the proxy and collects whatever comes back until the proxy closes the connection, which it must do in time.
export const exchangeWithProxy = async ({
  proxyPort,
  chunks,
  onConnected,
}: {
  proxyPort: number;
  chunks: (string | Buffer)[];
  onConnected?: (socket: Socket) => void | Promise<void>;
}): Promise<Exchange> => {
  const socket = connect({ host: '127.0.0.1', port: proxyPort });
  const receivedChunks: Buffer[] = [];
  let isTimedOut = false;

  socket.on('error', () => socket.destroy());
  socket.on('data', (chunk: Buffer) => receivedChunks.push(chunk));

  const timeout = setTimeout(() => {
    isTimedOut = true;
    socket.destroy();
  }, EXCHANGE_TIMEOUT_MS);

  await once(socket, 'connect');

  for (const chunk of chunks) {
    socket.write(chunk);
  }

  await onConnected?.(socket);

  if (!socket.closed) {
    // Not events.once: it would reject on the resets some cases expect.
    await new Promise((resolve) => socket.once('close', resolve));
  }

  clearTimeout(timeout);

  if (isTimedOut) {
    throw new Error('The proxy kept the connection open');
  }

  const received = Buffer.concat(receivedChunks);
  const firstLineEnd = received.indexOf('\r\n');

  return {
    received,
    statusLine:
      firstLineEnd === -1 ? null : received.toString('latin1', 0, firstLineEnd),
  };
};

// Resolves with the upstream socket once the proxy has forwarded a request head, and holds it open.
export const holdAfterRequestHead = (): {
  behavior: UpstreamBehavior;
  requestHeadReceived: Promise<Socket>;
} => {
  const { promise, resolve } = Promise.withResolvers<Socket>();

  return {
    behavior: afterRequestHead(resolve),
    requestHeadReceived: promise,
  };
};
