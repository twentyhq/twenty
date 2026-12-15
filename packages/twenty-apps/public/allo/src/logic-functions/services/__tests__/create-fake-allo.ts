import { isArray, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_TOPICS } from 'src/constants/allo-webhook-topics.constant';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';

type FakeAlloApiKey = {
  scopes: string[];
  team: { id: string; name?: string } | null;
};

export type FakeAlloWebhook = {
  id: string;
  url: string;
  topics?: string[];
  enabled: boolean;
  signing_secret: string | null;
  created_at?: string | null;
};

type FakeAlloCreation = Pick<FakeAlloWebhook, 'id' | 'created_at'>;

type FakeAlloAnswer = () =>
  Response | undefined | Promise<Response | undefined>;

const WEBHOOKS_PATH = '/v2/api/webhooks';
const CLOCK_START = Date.UTC(2026, 0, 1);
const API_KEY_PREFIX = 'Api-Key ';

const jsonResponse = ({
  body,
  status = 200,
}: {
  body: unknown;
  status?: number;
}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const errorResponse = ({ status, code }: { status: number; code: string }) =>
  jsonResponse({ body: { error: { code } }, status });

const parseWebhookRequestOrNull = (
  body: RequestInit['body'],
): { url: string; topics: string[] } | null => {
  const request: unknown = JSON.parse(String(body));

  if (
    !isJsonRecord(request) ||
    !isString(request.url) ||
    !isArray(request.topics)
  ) {
    return null;
  }

  return { url: request.url, topics: request.topics.filter(isString) };
};

const parseWebhookUpdateOrNull = (
  body: RequestInit['body'],
): { topics: string[] } | null => {
  const update: unknown = JSON.parse(String(body));

  if (!isJsonRecord(update) || !isArray(update.topics)) {
    return null;
  }

  return { topics: update.topics.filter(isString) };
};

export const createFakeAllo = () => {
  const apiKeys = new Map<string, FakeAlloApiKey>();
  const answers = new Map<string, FakeAlloAnswer>();
  const webhooks = new Map<string, FakeAlloWebhook>();
  const created = { count: 0 };
  const nextCreations: FakeAlloCreation[] = [];
  const clock = { tick: 0 };

  const storeWebhook = (webhook: FakeAlloWebhook) => {
    clock.tick += 1;
    webhooks.set(webhook.id, {
      topics: ALLO_WEBHOOK_TOPICS,
      created_at: new Date(CLOCK_START + clock.tick * 1_000).toISOString(),
      ...webhook,
    });
  };

  const findApiKey = (
    authorization: string | null,
  ): FakeAlloApiKey | undefined => {
    if (!authorization?.startsWith(API_KEY_PREFIX)) {
      return undefined;
    }

    return apiKeys.get(authorization.slice(API_KEY_PREFIX.length));
  };

  const findWebhook = (path: string): FakeAlloWebhook | undefined => {
    const webhookId = new RegExp(`^${WEBHOOKS_PATH}/([^/]+)$`).exec(path)?.[1];

    if (!isDefined(webhookId)) {
      return undefined;
    }

    return webhooks.get(decodeURIComponent(webhookId));
  };

  const createWebhook = (body: RequestInit['body']): Response => {
    const webhookRequest = parseWebhookRequestOrNull(body);

    if (!isDefined(webhookRequest)) {
      return errorResponse({ status: 400, code: 'INVALID_REQUEST' });
    }

    created.count += 1;

    const creation = nextCreations.shift() ?? {
      id: `ep_created_${created.count}`,
    };

    storeWebhook({
      ...webhookRequest,
      ...creation,
      enabled: true,
      signing_secret: `whsec_created_${created.count}`,
    });

    return jsonResponse({
      body: { data: webhooks.get(creation.id) },
      status: 201,
    });
  };

  const answerAuthorized = ({
    route,
    path,
    body,
    apiKey,
  }: {
    route: string;
    path: string;
    body: RequestInit['body'];
    apiKey: FakeAlloApiKey;
  }): Response => {
    if (route === 'GET /v2/api/me') {
      return jsonResponse({
        body: { data: { api_key_id: 'api-key-1', ...apiKey } },
      });
    }

    if (route === `GET ${WEBHOOKS_PATH}`) {
      return jsonResponse({
        body: {
          data: [...webhooks.values()].map(
            ({ signing_secret: _secret, ...listed }) => listed,
          ),
        },
      });
    }

    if (route === `POST ${WEBHOOKS_PATH}`) {
      return createWebhook(body);
    }

    const webhook = findWebhook(path);

    if (!isDefined(webhook)) {
      return errorResponse({ status: 404, code: 'NOT_FOUND' });
    }

    if (route.startsWith('PUT ')) {
      const update = parseWebhookUpdateOrNull(body);

      if (!isDefined(update)) {
        return errorResponse({ status: 400, code: 'INVALID_REQUEST' });
      }

      webhooks.set(webhook.id, { ...webhook, ...update });

      return jsonResponse({ body: { data: webhooks.get(webhook.id) } });
    }

    if (route.startsWith('DELETE ')) {
      webhooks.delete(webhook.id);

      return new Response(null, { status: 204 });
    }

    return jsonResponse({ body: { data: webhook } });
  };

  const fakeFetch = async (
    input: string | URL | Request,
    init?: RequestInit,
  ): Promise<Response> => {
    const { pathname } = new URL(input instanceof Request ? input.url : input);
    const route = `${init?.method ?? 'GET'} ${pathname}`;
    const answered = await answers.get(route)?.();

    if (isDefined(answered)) {
      return answered;
    }

    const apiKey = findApiKey(new Headers(init?.headers).get('Authorization'));

    if (!isDefined(apiKey)) {
      return errorResponse({ status: 401, code: 'API_KEY_INVALID' });
    }

    return answerAuthorized({
      route,
      path: pathname,
      body: init?.body,
      apiKey,
    });
  };

  return {
    fetch: fakeFetch,
    addApiKey: ({ apiKey, ...info }: FakeAlloApiKey & { apiKey: string }) => {
      apiKeys.set(apiKey, info);
    },
    addWebhooks: (webhooksToAdd: FakeAlloWebhook[]) => {
      for (const webhook of webhooksToAdd) {
        storeWebhook(webhook);
      }
    },
    listWebhooks: () => [...webhooks.values()],
    createNextWebhooksAs: (creations: FakeAlloCreation[]) => {
      nextCreations.push(...creations);
    },
    answer: ({
      method,
      path,
      respond,
    }: {
      method: string;
      path: string;
      respond: FakeAlloAnswer;
    }) => {
      answers.set(`${method} ${path}`, respond);
    },
  };
};
