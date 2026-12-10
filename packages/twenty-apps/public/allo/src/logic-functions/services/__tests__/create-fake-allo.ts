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

const WEBHOOKS_PATH = '/v2/api/webhooks';
const WEBHOOK_PATH_PATTERN = new RegExp(`^${WEBHOOKS_PATH}/([^/]+)$`);
const API_KEY_PREFIX = 'Api-Key ';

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
    body,
    apiKey,
  }: {
    method: string;
    path: string;
    body: RequestInit['body'];
    apiKey: FakeAlloApiKey;
  }): Response => {
    if (method === 'GET' && path === '/v2/api/me') {
      return jsonResponse({
        body: { data: { api_key_id: 'api-key-1', ...apiKey } },
      });
    }

    if (method === 'GET' && path === WEBHOOKS_PATH) {
      return jsonResponse({
        body: {
          data: [...webhooks.values()].map(
            ({ signing_secret: _secret, ...listed }) => listed,
          ),
        },
      });
    }

    if (method === 'POST' && path === WEBHOOKS_PATH) {
      return createWebhook(body);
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

    return jsonResponse({ body: { data: webhook } });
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
    const apiKey = authorization.startsWith(API_KEY_PREFIX)
      ? apiKeys.get(authorization.slice(API_KEY_PREFIX.length))
      : undefined;

    if (!isDefined(apiKey)) {
      return errorResponse({ status: 401, code: 'API_KEY_INVALID' });
    }

    return answerAuthorized({
      method,
      path: url.pathname,
      body: init?.body,
      apiKey,
    });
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
