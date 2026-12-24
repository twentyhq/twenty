import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallWebhookHandler } from 'src/logic-functions/aircall-webhook';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const TOKEN = '45XXYYZZa08';
const REGISTRATION_KEY = 'aircall-webhook:connection-1:setup-1';
const CLAIM_KEY = 'aircall-connection:connection-1:setup-1';

const deliver = ({
  connectionId = 'connection-1',
  body,
}: {
  connectionId?: string;
  body: object | null;
}) =>
  aircallWebhookHandler({
    queryStringParameters: { connectionId, setupId: 'setup-1' },
    body,
  });

describe('aircallWebhookHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, {
      webhookId: 'webhook-1',
      token: TOKEN,
    });
    fakeLogicFunctionSdk.claims.add(CLAIM_KEY);
    fakeLogicFunctionSdk.accessTokens.set('connection-1', 'id:token');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should accept an event that carries the token of the connection', async () => {
    await expect(
      deliver({ body: { event: 'call.ended', token: TOKEN } }),
    ).resolves.toEqual({ success: true, skipped: true, event: 'call.ended' });
  });

  it.each([
    {
      name: 'another token',
      delivery: { body: { event: 'call.ended', token: 'forged' } },
    },
    { name: 'no token', delivery: { body: { event: 'call.ended' } } },
    { name: 'no body', delivery: { body: null } },
    {
      name: 'a connection without a webhook',
      delivery: {
        connectionId: 'connection-2',
        body: { event: 'call.ended', token: TOKEN },
      },
    },
  ])('should refuse an event with $name', async ({ delivery }) => {
    await expect(deliver(delivery)).resolves.toMatchObject({ success: false });
    expect(fakeLogicFunctionSdk.claims).toContain(CLAIM_KEY);
  });

  it('should refuse an event of a disconnected connection and stop routing the next ones', async () => {
    fakeLogicFunctionSdk.accessTokens.clear();

    await expect(
      deliver({ body: { event: 'call.ended', token: TOKEN } }),
    ).resolves.toEqual({
      success: false,
      error: 'Aircall connection was disconnected',
    });
    expect(fakeLogicFunctionSdk.claims.size).toBe(0);
    expect(fakeLogicFunctionSdk.values.has(REGISTRATION_KEY)).toBe(false);
  });
});
