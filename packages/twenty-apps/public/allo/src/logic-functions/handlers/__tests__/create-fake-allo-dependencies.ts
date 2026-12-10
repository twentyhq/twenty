import { isDefined } from 'twenty-sdk/utils';
import { vi } from 'vitest';

import { type AlloApiClient } from 'src/logic-functions/types/allo-api-client.type';
import { type AlloWebhook } from 'src/logic-functions/types/allo-webhook.type';
import { type KeyValueStore } from 'src/logic-functions/types/key-value-store.type';
import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';

export type FakeAlloWebhook = AlloWebhook & { signingSecret: string | null };

export const createFakeAlloDependencies = ({
  webhooks = [],
  storedEntries = {},
}: {
  webhooks?: FakeAlloWebhook[];
  storedEntries?: Record<string, unknown>;
} = {}) => {
  const alloWebhooks = new Map(
    webhooks.map((webhook) => [webhook.id, { ...webhook }]),
  );
  const store = new Map(Object.entries(storedEntries));
  const createdWebhookIds: string[] = [];

  const notFound = (webhookId: string) =>
    new AlloApiError({
      method: 'GET',
      path: `/v2/api/webhooks/${webhookId}`,
      status: 404,
      code: 'NOT_FOUND',
    });

  const alloApiClient = {
    getApiKeyInfo: vi.fn(async () => ({ scopes: [], team: null })),
    listWebhooks: vi.fn(async () =>
      [...alloWebhooks.values()].map(({ id, url, isEnabled }) => ({
        id,
        url,
        isEnabled,
      })),
    ),
    getWebhookSigningSecret: vi.fn(async (webhookId: string) => {
      const webhook = alloWebhooks.get(webhookId);

      if (!isDefined(webhook)) {
        throw notFound(webhookId);
      }

      return webhook.signingSecret;
    }),
    createWebhook: vi.fn(async ({ url }: { url: string; topics: string[] }) => {
      const createdWebhookNumber = createdWebhookIds.length + 1;
      const webhook = {
        id: `ep_created_${createdWebhookNumber}`,
        url,
        isEnabled: true,
        signingSecret: `whsec_created_${createdWebhookNumber}`,
      };

      createdWebhookIds.push(webhook.id);
      alloWebhooks.set(webhook.id, webhook);

      return { id: webhook.id, signingSecret: webhook.signingSecret };
    }),
    deleteWebhook: vi.fn(async (webhookId: string) => {
      if (!alloWebhooks.delete(webhookId)) {
        throw notFound(webhookId);
      }
    }),
  } satisfies AlloApiClient;

  const keyValueStore = {
    get: vi.fn(async (key: string): Promise<unknown> => store.get(key) ?? null),
    set: vi.fn(async (key: string, value: unknown) => {
      store.set(key, value);
    }),
    delete: vi.fn(async (key: string) => store.delete(key)),
  } satisfies KeyValueStore;

  return {
    alloApiClient,
    alloWebhooks,
    store,
    keyValueStore,
    createAlloApiClient: vi.fn((_apiKey: string) => alloApiClient),
  };
};
