import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { aircallWebhookResolverHandler } from 'src/logic-functions/aircall-webhook-resolver';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

describe('aircallWebhookResolverHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.claims.add('aircall-connection:connection-1:setup-1');
  });

  it('should route a delivery to the workspace that claimed the connection', async () => {
    await expect(
      aircallWebhookResolverHandler({
        queryStringParameters: {
          connectionId: 'connection-1',
          setupId: 'setup-1',
        },
      }),
    ).resolves.toEqual({
      workspaceId: expect.any(String),
      targetLogicFunctionUniversalIdentifier:
        AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    });
  });

  it.each([
    {},
    { connectionId: 'connection-1' },
    { connectionId: 'connection-1', setupId: 'replaced' },
    { connectionId: 'removed', setupId: 'setup-1' },
  ])(
    'should answer 410 to a delivery for %j',
    async (queryStringParameters) => {
      await expect(
        aircallWebhookResolverHandler({ queryStringParameters }),
      ).resolves.toMatchObject({ status: 410 });
    },
  );
});
