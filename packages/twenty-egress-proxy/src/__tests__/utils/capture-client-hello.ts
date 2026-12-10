import { once } from 'node:events';
import { createServer } from 'node:net';
import { connect } from 'node:tls';

import { listenOnRandomPort } from './listen-on-random-port';

export const captureClientHello = async (
  servername: string,
): Promise<Buffer> => {
  const server = createServer();
  const port = await listenOnRandomPort(server);
  const clientHelloPromise = once(server, 'connection').then(
    async ([socket]) => {
      const [data]: Buffer[] = await once(socket, 'data');

      socket.destroy();

      return data;
    },
  );

  const tlsSocket = connect({ host: '127.0.0.1', port, servername });

  tlsSocket.on('error', () => tlsSocket.destroy());

  const clientHello = await clientHelloPromise;

  tlsSocket.destroy();
  server.close();

  return clientHello;
};
