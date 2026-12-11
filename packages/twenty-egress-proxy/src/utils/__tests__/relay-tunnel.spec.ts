import { once } from 'node:events';
import { connect, createServer } from 'node:net';
import { Duplex } from 'node:stream';

import { describe, expect, it, onTestFinished } from 'vitest';

import { listenOnRandomPort } from '../../__tests__/utils/listen-on-random-port';
import { relayTunnel } from '../relay-tunnel';

describe('relayTunnel', () => {
  it('closes a tunnel whose client stops reading after the upstream closed', async () => {
    const upstreamServer = createServer((socket) =>
      socket.end(Buffer.alloc(32 * 1_024)),
    );
    const upstreamPort = await listenOnRandomPort(upstreamServer);

    onTestFinished(() => {
      upstreamServer.close();
    });

    const upstreamSocket = connect({ host: '127.0.0.1', port: upstreamPort });

    await once(upstreamSocket, 'connect');

    // Takes the whole response into its buffer but never flushes it, like a client that stopped reading.
    const stalledClient = new Duplex({
      writableHighWaterMark: 1_024 * 1_024,
      read: () => undefined,
      write: () => undefined,
    });

    const closeReason = await relayTunnel({
      clientSocket: stalledClient,
      upstreamSocket,
      clientHello: Buffer.from('client hello'),
      idleTimeoutMs: 100,
      tokenExpiresAtMs: Date.now() + 60_000,
    });

    expect(closeReason).toBe('idle');
  });
});
