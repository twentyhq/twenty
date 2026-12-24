import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallWebhookHandler } from 'src/logic-functions/handlers/aircall-webhook-handler';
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

const deliver = ({
  connectionId = 'connection-1',
  body,
}: {
  connectionId?: string;
  body: object | null;
}) => aircallWebhookHandler({ queryStringParameters: { connectionId }, body });

describe('aircallWebhookHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.values.set('aircall-webhook:connection-1', {
      webhookId: 'webhook-1',
      token: TOKEN,
    });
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
  });
});
