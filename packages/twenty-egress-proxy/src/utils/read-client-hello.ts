import { type Duplex } from 'node:stream';

import { readTlsServerName } from './read-tls-server-name';

const CLIENT_HELLO_TIMEOUT_MS = 10_000;

// Leaves the socket paused with nothing consumed past the returned data, so it can be piped afterwards.
export const readClientHello = ({
  clientSocket,
  head,
}: {
  clientSocket: Duplex;
  head: Buffer;
}): Promise<{ data: Buffer; serverName: string | null } | null> =>
  new Promise((resolve) => {
    let data = head;

    const finish = (
      result: { data: Buffer; serverName: string | null } | null,
    ) => {
      clearTimeout(timeout);
      clientSocket.pause();
      clientSocket.off('data', onData);
      clientSocket.off('close', onClose);
      resolve(result);
    };

    const readServerName = () => {
      const result = readTlsServerName(data);

      if (result.status === 'complete') {
        finish({ data, serverName: result.serverName });
      } else if (result.status === 'invalid') {
        finish(null);
      }
    };

    const onData = (chunk: Buffer) => {
      data = Buffer.concat([data, chunk]);
      readServerName();
    };

    const onClose = () => finish(null);

    const timeout = setTimeout(() => finish(null), CLIENT_HELLO_TIMEOUT_MS);

    clientSocket.on('data', onData);
    clientSocket.once('close', onClose);
    readServerName();
  });
