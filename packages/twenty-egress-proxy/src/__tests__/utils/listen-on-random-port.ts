import { once } from 'node:events';
import { type Server } from 'node:net';

export const listenOnRandomPort = async (server: Server): Promise<number> => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  const address = server.address();

  if (address === null || typeof address === 'string') {
    throw new Error('Expected a TCP server');
  }

  return address.port;
};
