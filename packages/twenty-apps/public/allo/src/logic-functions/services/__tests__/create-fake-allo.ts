import { isDefined } from 'twenty-sdk/utils';

type FakeAlloApiKey = {
  scopes: string[];
  team: { id: string; name?: string } | null;
};

type FakeAlloAnswer = () => Response | Promise<Response>;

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

// Answers like Allo's public API, from the key and the request alone
export const createFakeAllo = () => {
  const apiKeys = new Map<string, FakeAlloApiKey>();
  const answers = new Map<string, FakeAlloAnswer>();

  const fetch = async (
    input: string | URL | Request,
    init?: RequestInit,
  ): Promise<Response> => {
    const url = new URL(input instanceof Request ? input.url : input);
    const method = init?.method ?? 'GET';
    const answer = answers.get(`${method} ${url.pathname}`);

    if (isDefined(answer)) {
      return answer();
    }

    const authorization = new Headers(init?.headers).get('Authorization') ?? '';
    const apiKey = authorization.startsWith(API_KEY_PREFIX)
      ? apiKeys.get(authorization.slice(API_KEY_PREFIX.length))
      : undefined;

    if (!isDefined(apiKey)) {
      return errorResponse({ status: 401, code: 'API_KEY_INVALID' });
    }

    if (method === 'GET' && url.pathname === '/v2/api/me') {
      return jsonResponse({
        body: { data: { api_key_id: 'api-key-1', ...apiKey } },
      });
    }

    return errorResponse({ status: 404, code: 'NOT_FOUND' });
  };

  return {
    fetch,
    addApiKey: ({ apiKey, ...info }: FakeAlloApiKey & { apiKey: string }) => {
      apiKeys.set(apiKey, info);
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
