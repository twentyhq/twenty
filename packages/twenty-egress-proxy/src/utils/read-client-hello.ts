import { type Duplex } from 'node:stream';

import { readTlsServerName } from './read-tls-server-name';

const CLIENT_HELLO_TIMEOUT_MS = 10_000;

export type ClientHelloReadResult =
  | { status: 'complete'; data: Buffer; serverName: string | null }
  | { status: 'invalid' }
  | { status: 'client-gone' };

// Leaves the socket paused with nothing consumed past the returned data, so it can be piped afterwards.
export const readClientHello = async ({
  clientSocket,
  head,
}: {
  clientSocket: Duplex;
  head: Buffer;
}): Promise<ClientHelloReadResult> => {
  // The client can leave while the proxy resolves DNS and connects upstream.
  if (clientSocket.destroyed || clientSocket.readableEnded) {
    return { status: 'client-gone' };
  }

  let data = head;
  let result = readTlsServerName(data);

  if (result.status === 'incomplete') {
    // Pulls chunks instead of listening for 'data', so a throw while parsing rejects this promise.
    const chunks = clientSocket.iterator({ destroyOnReturn: false });
    let timeout: NodeJS.Timeout | undefined;
    const timedOut = new Promise<'timed-out'>((resolve) => {
      timeout = setTimeout(() => resolve('timed-out'), CLIENT_HELLO_TIMEOUT_MS);
    });

    try {
      while (result.status === 'incomplete') {
        // The iterator ends on 'end' and throws once the socket is destroyed, which covers a client that left.
        const next = await Promise.race([chunks.next(), timedOut]).catch(
          () => null,
        );

        if (next === 'timed-out') {
          return { status: 'invalid' };
        }

        if (next === null || next.done === true) {
          return { status: 'client-gone' };
        }

        data = Buffer.concat([data, next.value]);
        result = readTlsServerName(data);
      }

      await chunks.return?.();
    } finally {
      clearTimeout(timeout);
    }
  }

  return result.status === 'complete'
    ? { status: 'complete', data, serverName: result.serverName }
    : { status: 'invalid' };
};
