import { createServer, type Server } from 'node:net';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { listenOnRandomPort } from '../../__tests__/utils/listen-on-random-port';
import { connectUpstream } from '../connect-upstream';

describe('connectUpstream', () => {
  let upstreamServer: Server;
  let upstreamPort: number;

  beforeEach(async () => {
    upstreamServer = createServer((socket) => socket.destroy());
    upstreamPort = await listenOnRandomPort(upstreamServer);
  });

  afterEach(() => {
    upstreamServer.close();
  });

  it('falls back to the next checked address when one is unreachable', async () => {
    const upstream = await connectUpstream({
      addresses: ['::1', '127.0.0.1'],
      port: upstreamPort,
    });

    upstream?.socket.destroy();

    expect(upstream?.address).toBe('127.0.0.1');
  });

  it('returns null when no address is reachable', async () => {
    expect(
      await connectUpstream({ addresses: ['::1'], port: upstreamPort }),
    ).toBeNull();
  });
});
