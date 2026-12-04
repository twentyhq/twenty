import { once } from 'node:events';
import { createServer } from 'node:http';
import { connect } from 'node:net';

import { describe, expect, it } from 'vitest';

import { listenOnRandomPort } from '../../__tests__/utils/listen-on-random-port';
import { drainEgressProxyServer } from '../drain-egress-proxy-server';

const openTunnel = async (port: number) => {
  const socket = connect({ host: '127.0.0.1', port });

  socket.write('CONNECT api.example.test:443 HTTP/1.1\r\n\r\n');
  await once(socket, 'data');

  return socket;
};

describe('drainEgressProxyServer', () => {
  it('refuses new connections and waits for open tunnels to end', async () => {
    const server = createServer().on('connect', (_request, clientSocket) => {
      clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      clientSocket.on('data', (data) => clientSocket.write(data));
      clientSocket.on('end', () => clientSocket.destroy());
    });
    const port = await listenOnRandomPort(server);
    const tunnel = await openTunnel(port);

    let isDrained = false;
    const drained = drainEgressProxyServer({
      server,
      gracePeriodMs: 60_000,
    }).then(() => {
      isDrained = true;
    });

    const newConnection = connect({ host: '127.0.0.1', port });
    const [newConnectionError] = await once(newConnection, 'error');

    expect(newConnectionError).toMatchObject({ code: 'ECONNREFUSED' });

    tunnel.write('still open');
    const [echoed] = await once(tunnel, 'data');

    expect(echoed.toString()).toBe('still open');
    expect(isDrained).toBe(false);

    tunnel.destroy();
    await drained;

    expect(isDrained).toBe(true);
  });

  it('gives up on open tunnels after the grace period', async () => {
    const server = createServer().on('connect', (_request, clientSocket) => {
      clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    });
    const port = await listenOnRandomPort(server);
    const tunnel = await openTunnel(port);

    await drainEgressProxyServer({ server, gracePeriodMs: 50 });

    tunnel.destroy();
  });
});
