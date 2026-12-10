import { isDefined } from 'twenty-sdk/utils';

type FakeAlloApiKey = {
  scopes: string[];
  team: { id: string; name?: string } | null;
};

export type FakeAlloWebhook = {
  id: string;
  url: string;
  topics?: string[];
  enabled?: boolean;
  signing_secret: string | null;
};

type FakeAlloAnswer = () =>
  Response | undefined | Promise<Response | undefined>;

const jsonResponse = ({ body, status }: { body: unknown; status: number }) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const errorResponse = ({ status, code }: { status: number; code: string }) =>
  jsonResponse({ body: { error: { code } }, status });

const WEBHOOK_PATH_PATTERN = /^\/v2\/api\/webhooks\/([^/]+)$/;

// Answers like Allo's public API, from the key and the request alone
export const createFakeAllo = () => {
  const apiKeys = new Map<string, FakeAlloApiKey>();
  const answers = new Map<string, FakeAlloAnswer>();
  const webhooks = new Map<string, FakeAlloWebhook>();
  const created = { count: 0 };

  const createWebhook = (body: unknown): Response => {
    const { url, topics } = JSON.parse(String(body));

    created.count += 1;

    const webhook = {
      id: `ep_created_${created.count}`,
      url,
      topics,
      enabled: true,
      signing_secret: `whsec_created_${created.count}`,
    };

    webhooks.set(webhook.id, webhook);

    return jsonResponse({ body: { data: webhook }, status: 201 });
  };

  const answerAuthorized = ({
    method,
    path,
    init,
    apiKey,
  }: {
    method: string;
    path: string;
    init?: RequestInit;
    apiKey: FakeAlloApiKey;
  }): Response => {
    if (method === 'GET' && path === '/v2/api/me') {
      return jsonResponse({
        body: { data: { api_key_id: 'api-key-1', ...apiKey } },
        status: 200,
      });
    }

    if (method === 'GET' && path === '/v2/api/webhooks') {
      return jsonResponse({
        body: {
          data: [...webhooks.values()].map(
            ({ signing_secret: _secret, ...listed }) => listed,
          ),
        },
        status: 200,
      });
    }

    if (method === 'POST' && path === '/v2/api/webhooks') {
      return createWebhook(init?.body);
    }

    const webhookId = WEBHOOK_PATH_PATTERN.exec(path)?.[1];
    const webhook = isDefined(webhookId)
      ? webhooks.get(decodeURIComponent(webhookId))
      : undefined;

    if (!isDefined(webhook)) {
      return errorResponse({ status: 404, code: 'NOT_FOUND' });
    }

    if (method === 'DELETE') {
      webhooks.delete(webhook.id);

      return new Response(null, { status: 204 });
    }

    return jsonResponse({ body: { data: webhook }, status: 200 });
  };

  const fetch = async (
    input: string | URL | Request,
    init?: RequestInit,
  ): Promise<Response> => {
    const url = new URL(input instanceof Request ? input.url : input);
    const method = init?.method ?? 'GET';
    const answered = await answers.get(`${method} ${url.pathname}`)?.();

    if (isDefined(answered)) {
      return answered;
    }

    const authorization = new Headers(init?.headers).get('Authorization') ?? '';
    const apiKey = authorization.startsWith('Api-Key ')
      ? apiKeys.get(authorization.slice('Api-Key '.length))
      : undefined;

    if (!isDefined(apiKey)) {
      return errorResponse({ status: 401, code: 'API_KEY_INVALID' });
    }

    return answerAuthorized({ method, path: url.pathname, init, apiKey });
  };

  return {
    fetch,
    addApiKey: ({ apiKey, ...info }: FakeAlloApiKey & { apiKey: string }) => {
      apiKeys.set(apiKey, info);
    },
    addWebhooks: (webhooksToAdd: FakeAlloWebhook[]) => {
      for (const webhook of webhooksToAdd) {
        webhooks.set(webhook.id, webhook);
      }
    },
    listWebhooks: () => [...webhooks.values()],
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
