import { once } from 'node:events';
import { createServer } from 'node:net';
import { connect } from 'node:tls';

import { describe, expect, it } from 'vitest';

import { listenOnRandomPort } from '../../__tests__/utils/listen-on-random-port';
import { readTlsServerName } from '../read-tls-server-name';

const captureClientHello = async (servername: string): Promise<Buffer> => {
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

describe('readTlsServerName', () => {
  it('reads the server name of a ClientHello', async () => {
    const clientHello = await captureClientHello('api.example.com');

    expect(readTlsServerName(clientHello)).toEqual({
      status: 'complete',
      serverName: 'api.example.com',
    });
  });

  it('reads a ClientHello without a server name', async () => {
    const clientHello = await captureClientHello('');

    expect(readTlsServerName(clientHello)).toEqual({
      status: 'complete',
      serverName: null,
    });
  });

  it('waits for the rest of a partial ClientHello', async () => {
    const clientHello = await captureClientHello('api.example.com');

    expect(readTlsServerName(clientHello.subarray(0, 3))).toEqual({
      status: 'incomplete',
    });
    expect(readTlsServerName(clientHello.subarray(0, 40))).toEqual({
      status: 'incomplete',
    });
  });

  it('refuses data that is not a TLS handshake', () => {
    expect(
      readTlsServerName(Buffer.from('GET / HTTP/1.1\r\nHost: a\r\n\r\n')),
    ).toEqual({ status: 'invalid' });
  });

  it('refuses a ClientHello whose lengths overflow the record', async () => {
    const clientHello = Buffer.from(
      await captureClientHello('api.example.com'),
    );

    clientHello.writeUIntBE(0xffffff, 6, 3);

    expect(readTlsServerName(clientHello)).toEqual({ status: 'invalid' });
  });
});
