import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AIRCALL_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  fakeAircall,
  type FakeAircallWebhook,
} from 'src/logic-functions/services/__tests__/fake-aircall';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
const OTHER_CONNECTION_ID = '9d1c2b3a-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const SERVER_ROUTES_URL =
  'https://api.twenty.com/webhooks/server/registration-1';
const WEBHOOK_URL = `${SERVER_ROUTES_URL}/${AIRCALL_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER}?connectionId=${CONNECTION_ID}&setupId=first`;
const REGISTRATION_KEY = `aircall-webhook:${CONNECTION_ID}:first`;
const CLAIM_KEY = `aircall-connection:${CONNECTION_ID}:first`;

const buildWebhook = (
  overrides: Partial<FakeAircallWebhook> = {},
): FakeAircallWebhook => ({
  webhook_id: 'existing',
  url: WEBHOOK_URL,
  token: 'existing-token',
  active: true,
  events: [
    'call.created',
    'call.ended',
    'call.comm_assets_generated',
    'transcription.created',
    'summary.created',
  ],
  ...overrides,
});

const buildService = () => new AircallWebhookRegistrationService(CONNECTION_ID);

const expectNothingLeftInTwenty = () => {
  expect([...fakeLogicFunctionSdk.values.keys()]).not.toContainEqual(
    expect.stringContaining('aircall-webhook:'),
  );
  expect(fakeLogicFunctionSdk.claims.size).toBe(0);
};

const createSignal = () => {
  const listeners: (() => void)[] = [];

  return {
    promise: new Promise<void>((resolve) => listeners.push(resolve)),
    send: () => listeners.forEach((listener) => listener()),
  };
};

const holdAnswer = ({
  method,
  occurrence,
}: {
  method: string;
  occurrence: number;
}) => {
  const reached = createSignal();
  const released = createSignal();
  const matchingRequests: string[] = [];

  vi.stubGlobal('fetch', async (...parameters: Parameters<typeof fetch>) => {
    const response = await fakeAircall.fetch(...parameters);

    if (parameters[1]?.method === method) {
      matchingRequests.push(method);
    }

    if (matchingRequests.length === occurrence) {
      vi.stubGlobal('fetch', fakeAircall.fetch);
      reached.send();
      await released.promise;
    }

    return response;
  });

  return { reached: reached.promise, release: released.send };
};

const listWebhookIds = () =>
  fakeAircall.webhooks.map(({ webhook_id }) => webhook_id);

describe('AircallWebhookRegistrationService', () => {
  beforeEach(() => {
    fakeAircall.reset();
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.accessTokens.set(CONNECTION_ID, 'id:token');
    vi.stubGlobal('fetch', fakeAircall.fetch);
    vi.stubEnv('TWENTY_SERVER_ROUTES_URL', SERVER_ROUTES_URL);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  describe('registerOrThrow', () => {
    it('should create a webhook for finished calls, store its token and claim the connection', async () => {
      await buildService().registerOrThrow();

      expect(fakeAircall.webhooks).toEqual([
        {
          webhook_id: 'webhook-1',
          token: 'token-1',
          active: true,
          custom_name: 'Twenty',
          url: WEBHOOK_URL,
          events: [
            'call.created',
            'call.ended',
            'call.comm_assets_generated',
            'transcription.created',
            'summary.created',
          ],
        },
      ]);
      expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual({
        webhookId: 'webhook-1',
        token: 'token-1',
      });
      expect(fakeLogicFunctionSdk.claims).toContain(CLAIM_KEY);
    });

    it('should keep the same webhook when it runs again', async () => {
      await buildService().registerOrThrow();
      await buildService().registerOrThrow();

      expect(listWebhookIds()).toEqual(['webhook-1']);
    });

    it.each([
      { name: 'was turned off', overrides: { active: false } },
      { name: 'lost its events', overrides: { events: ['call.created'] } },
      {
        name: 'was made before recordings',
        overrides: { events: ['call.ended'] },
      },
      {
        name: 'points at the old address of the server',
        overrides: {
          url: `https://old.twenty.com/hook?connectionId=${CONNECTION_ID}&setupId=first`,
        },
      },
    ])('should restore a webhook that $name', async ({ overrides }) => {
      fakeAircall.webhooks.push(buildWebhook(overrides));

      await buildService().registerOrThrow();

      expect(fakeAircall.webhooks).toEqual([buildWebhook()]);
    });

    it('should keep the oldest of several webhooks and leave those of others alone', async () => {
      fakeAircall.webhooks.push(
        buildWebhook({
          webhook_id: 'other-connection',
          url: WEBHOOK_URL.replace(CONNECTION_ID, OTHER_CONNECTION_ID),
        }),
        buildWebhook({ webhook_id: 'dashboard', url: 'https://example.com' }),
        buildWebhook({ webhook_id: 'oldest', token: 'oldest-token' }),
        buildWebhook({ webhook_id: 'duplicate' }),
      );

      await buildService().registerOrThrow();

      expect(listWebhookIds()).toEqual([
        'other-connection',
        'dashboard',
        'oldest',
      ]);
      expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual({
        webhookId: 'oldest',
        token: 'oldest-token',
      });
    });

    it('should find its webhook on the second page', async () => {
      fakeAircall.webhooks.push(
        ...Array.from({ length: 50 }, (_, index) =>
          buildWebhook({
            webhook_id: `other-${index}`,
            url: 'https://example.com',
          }),
        ),
        buildWebhook(),
      );

      await buildService().registerOrThrow();

      expect(fakeAircall.webhooks).toHaveLength(51);
    });

    it('should remove the webhook when the connection was removed meanwhile', async () => {
      vi.stubGlobal('fetch', (...parameters: Parameters<typeof fetch>) => {
        fakeLogicFunctionSdk.accessTokens.delete(CONNECTION_ID);

        return fakeAircall.fetch(...parameters);
      });

      await expect(buildService().registerOrThrow()).rejects.toThrow(
        'not found',
      );
      expect(fakeAircall.webhooks).toEqual([]);
      expectNothingLeftInTwenty();
    });

    it('should not claim the connection again when it was disconnected meanwhile', async () => {
      await buildService().registerOrThrow();

      const listing = holdAnswer({ method: 'GET', occurrence: 2 });
      const registration = buildService().registerOrThrow();

      await listing.reached;
      await buildService().disconnectOrThrow();
      listing.release();

      await expect(registration).rejects.toThrow('was disconnected');
      expect(fakeAircall.webhooks).toEqual([]);
      expectNothingLeftInTwenty();
    });
  });

  describe('reconnecting', () => {
    it('should keep the new webhook when an older registration ends after the reconnect', async () => {
      const connectionAnswer = createSignal();

      // The second answer is the final check of the registration
      fakeLogicFunctionSdk.connectionAnswerDelays.push(
        Promise.resolve(),
        connectionAnswer.promise,
      );

      const olderRegistration = buildService().registerOrThrow();

      await vi.waitFor(() =>
        expect(fakeLogicFunctionSdk.connectionAnswerDelays).toEqual([]),
      );
      await buildService().disconnectOrThrow();
      await buildService().registerOrThrow();
      connectionAnswer.send();

      await expect(olderRegistration).rejects.toThrow('was disconnected');
      expect(fakeAircall.webhooks).toHaveLength(1);
      await expect(buildService().findWebhookStateOrThrow()).resolves.toBe(
        'DELIVERING',
      );
    });

    it('should replace a webhook that could not be deleted while disconnecting', async () => {
      await buildService().registerOrThrow();
      fakeAircall.failWith({ method: 'DELETE', status: 503 });
      await expect(buildService().disconnectOrThrow()).rejects.toThrow();
      fakeAircall.recover();

      await buildService().registerOrThrow();

      expect(fakeAircall.webhooks).toHaveLength(1);
      await expect(buildService().findWebhookStateOrThrow()).resolves.toBe(
        'DELIVERING',
      );
    });
  });

  describe('disconnectOrThrow', () => {
    it('should delete the webhook and forget the connection', async () => {
      await buildService().registerOrThrow();
      await buildService().disconnectOrThrow();

      expect(fakeAircall.webhooks).toEqual([]);
      expectNothingLeftInTwenty();
    });

    it('should do nothing when it runs again without the credentials', async () => {
      await buildService().registerOrThrow();
      await buildService().disconnectOrThrow();
      fakeLogicFunctionSdk.accessTokens.clear();

      await expect(buildService().disconnectOrThrow()).resolves.toBeUndefined();
    });

    it('should succeed when the webhook was already deleted in Aircall', async () => {
      await buildService().registerOrThrow();
      fakeAircall.webhooks.length = 0;

      await expect(buildService().disconnectOrThrow()).resolves.toBeUndefined();
    });

    it('should undo a registration that completes while Aircall deletes the webhook', async () => {
      await buildService().registerOrThrow();

      const deletion = holdAnswer({ method: 'DELETE', occurrence: 1 });
      const disconnection = buildService().disconnectOrThrow();

      await deletion.reached;
      await buildService().registerOrThrow();
      deletion.release();
      await disconnection;

      expect(fakeAircall.webhooks).toEqual([]);
      expectNothingLeftInTwenty();
    });

    it.each([
      { name: 'claim', failingKey: CLAIM_KEY },
      { name: 'token', failingKey: REGISTRATION_KEY },
    ])(
      'should still revoke everything else when the $name cannot be deleted',
      async ({ failingKey }) => {
        await buildService().registerOrThrow();
        fakeLogicFunctionSdk.keysFailingToDelete.add(failingKey);

        await expect(buildService().disconnectOrThrow()).rejects.toThrow(
          `Could not delete ${failingKey}`,
        );
        expect(fakeAircall.webhooks).toEqual([]);
        expect([
          ...fakeLogicFunctionSdk.claims,
          ...fakeLogicFunctionSdk.values.keys(),
        ]).toEqual(
          expect.not.arrayContaining(
            [CLAIM_KEY, REGISTRATION_KEY].filter((key) => key !== failingKey),
          ),
        );
      },
    );

    it('should forget the token and stop routing deliveries even when Aircall is down', async () => {
      await buildService().registerOrThrow();
      fakeAircall.failWith({ method: 'DELETE', status: 503 });

      await expect(buildService().disconnectOrThrow()).rejects.toThrow(
        'Aircall DELETE /v1/webhooks/webhook-1 answered HTTP 503',
      );
      expectNothingLeftInTwenty();
    });
  });

  describe('findWebhookStateOrThrow', () => {
    it('should say the setup is incomplete before the webhook is registered', async () => {
      await expect(buildService().findWebhookStateOrThrow()).resolves.toBe(
        'SETUP_INCOMPLETE',
      );
    });

    it('should say calls are delivered once the webhook is registered', async () => {
      await buildService().registerOrThrow();

      await expect(buildService().findWebhookStateOrThrow()).resolves.toBe(
        'DELIVERING',
      );
    });

    it('should notice a webhook that Aircall turned off', async () => {
      await buildService().registerOrThrow();
      fakeAircall.webhooks.forEach((webhook) => {
        webhook.active = false;
      });

      await expect(buildService().findWebhookStateOrThrow()).resolves.toBe(
        'NOT_DELIVERING',
      );
    });

    it('should notice a webhook that was deleted in Aircall', async () => {
      await buildService().registerOrThrow();
      fakeAircall.webhooks.length = 0;

      await expect(buildService().findWebhookStateOrThrow()).resolves.toBe(
        'NOT_DELIVERING',
      );
    });

    it('should ask for a new key when Aircall rejects the stored one', async () => {
      await buildService().registerOrThrow();
      fakeAircall.failWith({ method: 'GET', status: 403 });

      await expect(buildService().findWebhookStateOrThrow()).resolves.toBe(
        'KEY_REJECTED',
      );
      expect(fakeLogicFunctionSdk.authFailureReports).toEqual([
        expect.objectContaining({ connectionId: CONNECTION_ID }),
      ]);
    });

    it('should throw rather than guess when Aircall is down', async () => {
      await buildService().registerOrThrow();
      fakeAircall.failWith({ method: 'GET', status: 503 });

      await expect(buildService().findWebhookStateOrThrow()).rejects.toThrow(
        'HTTP 503',
      );
    });
  });
});
