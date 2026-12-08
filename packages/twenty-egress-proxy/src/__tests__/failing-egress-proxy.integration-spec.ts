import { once } from 'node:events';

import { signEgressProxyToken } from 'twenty-shared/logic-function';
import { describe, expect, it } from 'vitest';

import {
  ALLOWED_HOST,
  RUN_IDENTITY,
  sendClientHelloUntilClosed,
  startEgressProxy,
} from './utils/start-egress-proxy';

describe('Egress proxy refuses what a run is not allowed to reach (integration)', () => {
  it('asks for credentials when the token is missing, expired or forged', async () => {
    const { sendConnect, signToken, logEvents } = await startEgressProxy();
    const forgedToken = await signEgressProxyToken({
      claims: {
        ...RUN_IDENTITY,
        allowedOutboundHosts: [ALLOWED_HOST],
        exp: 2 ** 31,
      },
      privateKey: (
        await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify'])
      ).privateKey,
    });

    for (const token of [
      null,
      await signToken({ exp: Math.floor(Date.now() / 1_000) - 1 }),
      forgedToken,
    ]) {
      expect((await sendConnect({ token })).statusCode).toBe(407);
    }

    expect(logEvents).toEqual(
      Array(3).fill(
        expect.objectContaining({ event: 'refused', reason: 'invalid-token' }),
      ),
    );
  });

  it.each([
    {
      reason: 'host-not-allowed',
      statusCode: 403,
      request: { host: 'other.example.test' },
    },
    {
      reason: 'dns-failure',
      statusCode: 502,
      request: { host: 'unresolved.example.com' },
      allowedOutboundHosts: ['unresolved.example.com'],
    },
  ])(
    'refuses with $statusCode for $reason',
    async ({ reason, statusCode, request, allowedOutboundHosts }) => {
      const { sendConnect, signToken, logEvents } = await startEgressProxy();

      const response = await sendConnect({
        ...request,
        token: await signToken(
          allowedOutboundHosts ? { allowedOutboundHosts } : {},
        ),
      });

      expect(response.statusCode).toBe(statusCode);
      expect(logEvents).toEqual([
        expect.objectContaining({ event: 'refused', reason, ...RUN_IDENTITY }),
      ]);
    },
  );

  it('refuses a host that resolves to a non-public address', async () => {
    const { sendConnect, signToken, logEvents } = await startEgressProxy({
      isAllowedAddress: () => false,
    });

    const { statusCode } = await sendConnect({ token: await signToken() });

    expect(statusCode).toBe(403);
    expect(logEvents).toEqual([
      expect.objectContaining({ reason: 'address-not-allowed' }),
    ]);
  });

  it('closes the tunnel when the TLS server name is not the requested host', async () => {
    const { sendConnect, signToken, upstreamReceivedData, logEvents } =
      await startEgressProxy();

    const { statusCode, socket } = await sendConnect({
      token: await signToken(),
    });

    expect(statusCode).toBe(200);

    await sendClientHelloUntilClosed({
      socket,
      servername: 'other.example.test',
    });

    expect(upstreamReceivedData).toEqual([]);
    expect(logEvents).toEqual([
      expect.objectContaining({ reason: 'server-name-mismatch' }),
    ]);
  });

  it('closes a tunnel that does not start with TLS', async () => {
    const { sendConnect, signToken, upstreamReceivedData, logEvents } =
      await startEgressProxy();

    const { statusCode, socket } = await sendConnect({
      token: await signToken(),
    });

    expect(statusCode).toBe(200);

    socket.write('EHLO twenty.example.test\r\n');
    await once(socket, 'close');

    expect(upstreamReceivedData).toEqual([]);
    expect(logEvents).toEqual([
      expect.objectContaining({ reason: 'server-name-mismatch' }),
    ]);
  });
});
