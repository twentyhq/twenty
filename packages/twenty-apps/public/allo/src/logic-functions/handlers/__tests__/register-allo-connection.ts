import { vi } from 'vitest';

import { alloRegisterConnectionHandler } from 'src/logic-functions/handlers/allo-register-connection-handler';
import { type createFakeAlloDependencies } from 'src/logic-functions/handlers/__tests__/create-fake-allo-dependencies';
import { type GetConnection } from 'src/logic-functions/types/get-connection.type';
import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';

export const CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
export const OTHER_CONNECTION_ID = '9d1c2b3a-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
export const FUNCTIONS_URL = 'https://acme.withtwenty.com';
export const WEBHOOK_URL = `${FUNCTIONS_URL}/webhook/allo?connectionId=${CONNECTION_ID}`;
export const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
export const REGISTRATION_FAILURE_KEY = `allo-webhook-registration-failed:${CONNECTION_ID}`;

export const buildAlloApiError = (status: number) =>
  new AlloApiError({
    method: 'POST',
    path: '/v2/api/webhooks',
    status,
    code: null,
  });

export const registerAlloConnection = ({
  dependencies,
  functionsUrl = FUNCTIONS_URL,
  apiUrl = 'https://api.twenty.com',
  connectedAccountId = CONNECTION_ID,
  getConnection = vi.fn(async () => ({ accessToken: 'ak_live_test_key' })),
}: {
  dependencies: ReturnType<typeof createFakeAlloDependencies>;
  functionsUrl?: string;
  apiUrl?: string;
  connectedAccountId?: string;
  getConnection?: GetConnection;
}) =>
  alloRegisterConnectionHandler({
    payload: { connectedAccountId },
    functionsUrl,
    apiUrl,
    getConnection,
    createAlloApiClient: dependencies.createAlloApiClient,
    keyValueStore: dependencies.keyValueStore,
  });
