import { isDefined } from 'twenty-sdk/utils';

export type FakeAircallWebhook = {
  webhook_id: string;
  url: string;
  token: string;
  active: boolean;
  events: string[];
};

const WEBHOOKS_PATH = '/v1/webhooks';
const PAGE_SIZE = 50;

const webhooks: FakeAircallWebhook[] = [];
const requests: string[] = [];
const insightCards: { path: string; contents: object[] }[] = [];
const failures = new Map<string, number>();

const findIndexById = (id: string) =>
  webhooks.findIndex(({ webhook_id }) => webhook_id === id);

const listPage = (page: number) =>
  Response.json({
    meta: {
      next_page_link:
        webhooks.length > page * PAGE_SIZE
          ? 'https://api.aircall.io/next'
          : null,
    },
    webhooks: webhooks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
  });

export const fakeAircall = {
  webhooks,
  requests,
  insightCards,
  reset: () => {
    webhooks.length = 0;
    requests.length = 0;
    insightCards.length = 0;
    failures.clear();
  },
  failWith: ({ method, status }: { method: string; status: number }) => {
    failures.set(method, status);
  },
  recover: () => failures.clear(),
  fetch: async (
    input: string | URL | Request,
    { method = 'GET', body }: RequestInit = {},
  ): Promise<Response> => {
    const url = new URL(String(input));
    const failure = failures.get(method);

    requests.push(`${method} ${url.pathname}`);

    if (isDefined(failure)) {
      return Response.json({ message: 'Failure' }, { status: failure });
    }

    if (method === 'GET') {
      return listPage(Number(url.searchParams.get('page')));
    }

    if (url.pathname.endsWith('/insight_cards')) {
      insightCards.push({ path: url.pathname, ...JSON.parse(String(body)) });

      return new Response(null, { status: 201 });
    }

    if (method === 'POST') {
      const number = webhooks.length + 1;
      const webhook: FakeAircallWebhook = {
        webhook_id: `webhook-${number}`,
        token: `token-${number}`,
        active: true,
        ...JSON.parse(String(body)),
      };

      webhooks.push(webhook);

      return Response.json({ webhook }, { status: 201 });
    }

    const index = findIndexById(url.pathname.slice(WEBHOOKS_PATH.length + 1));
    const webhook = webhooks[index];

    if (!isDefined(webhook)) {
      return Response.json({ message: 'Not found' }, { status: 404 });
    }

    if (method === 'DELETE') {
      webhooks.splice(index, 1);

      return new Response(null, { status: 204 });
    }

    Object.assign(webhook, JSON.parse(String(body)));

    return Response.json({ webhook });
  },
};
