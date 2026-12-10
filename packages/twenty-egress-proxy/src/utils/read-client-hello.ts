import { type Duplex } from 'node:stream';

import { readTlsServerName } from './read-tls-server-name';

const CLIENT_HELLO_TIMEOUT_MS = 10_000;

export type ClientHelloReadResult =
  | { status: 'complete'; data: Buffer; serverName: string | null }
  | { status: 'invalid' }
  | { status: 'client-gone' };

// Leaves the socket paused with nothing consumed past the returned data, so it can be piped afterwards.
export const readClientHello = ({
  clientSocket,
  head,
}: {
  clientSocket: Duplex;
  head: Buffer;
}): Promise<ClientHelloReadResult> =>
  new Promise((resolve) => {
    // The client can leave while the proxy resolves DNS and connects upstream, before these listeners exist.
    if (clientSocket.destroyed || clientSocket.readableEnded) {
      resolve({ status: 'client-gone' });

      return;
    }

    let data = head;

    const finish = (result: ClientHelloReadResult) => {
      clearTimeout(timeout);
      clientSocket.pause();
      clientSocket.off('data', onData);
      clientSocket.off('end', onClientGone);
      clientSocket.off('close', onClientGone);
      resolve(result);
    };

    const readServerName = () => {
      const result = readTlsServerName(data);

      if (result.status === 'complete') {
        finish({ status: 'complete', data, serverName: result.serverName });
      } else if (result.status === 'invalid') {
        finish({ status: 'invalid' });
      }
    };

    const onData = (chunk: Buffer) => {
      data = Buffer.concat([data, chunk]);
      readServerName();
    };

    // The proxy's server keeps half-open sockets, so a client that ends its side only emits 'end'.
    const onClientGone = () => finish({ status: 'client-gone' });

    const timeout = setTimeout(
      () => finish({ status: 'invalid' }),
      CLIENT_HELLO_TIMEOUT_MS,
    );

    clientSocket.on('data', onData);
    clientSocket.once('end', onClientGone);
    clientSocket.once('close', onClientGone);
    readServerName();
  });
