import { isArray, isNonEmptyString, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_TOPICS } from 'src/constants/allo-webhook-topics.constant';
import {
  isJsonRecord,
  type JsonRecord,
} from 'src/logic-functions/utils/is-json-record.util';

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

export type FakeAlloPerson = JsonRecord & { id: string; numbers: string[] };

export type FakeAlloCompany = JsonRecord & { id: string; name: string };

type FakeAlloAnswer = () =>
  Response | undefined | Promise<Response | undefined>;

const WEBHOOKS_PATH = '/v2/api/webhooks';
const PEOPLE_PATH = '/v2/api/crm/people';
const COMPANIES_PATH = '/v2/api/crm/companies';
const PERSON_ATTRIBUTES_PATH = '/v2/api/crm/attributes';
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
  const people = new Map<string, FakeAlloPerson>();
  const createdPeople = { count: 0 };
  const companies = new Map<string, FakeAlloCompany>();
  const personAttributes = new Map<string, string>();

  const createPersonAttribute = (body: RequestInit['body']): Response => {
    const request: unknown = JSON.parse(String(body));

    if (
      !isJsonRecord(request) ||
      !isNonEmptyString(request.label) ||
      request.type !== 'TEXT'
    ) {
      return errorResponse({ status: 400, code: 'INVALID_REQUEST' });
    }

    const key = request.label.toLowerCase();
    const isExistingAttribute = personAttributes.has(key);

    personAttributes.set(key, request.label);

    return jsonResponse({
      status: 201,
      body: {
        data: {
          key,
          label: request.label,
          type: 'TEXT',
          already_existed: isExistingAttribute,
        },
      },
    });
  };

  const answerCompanies = ({
    route,
    path,
    body,
  }: {
    route: string;
    path: string;
    body: RequestInit['body'];
  }): Response => {
    const storedCompany = companies.get(
      decodeURIComponent(path.slice(`${COMPANIES_PATH}/`.length)),
    );

    const isStoredCompanyRoute =
      route.startsWith('GET ') || route.startsWith('PUT ');

    if (isStoredCompanyRoute && !isDefined(storedCompany)) {
      return errorResponse({ status: 404, code: 'COMPANY_NOT_FOUND' });
    }

    if (route.startsWith('GET ')) {
      return jsonResponse({ body: { data: storedCompany } });
    }

    const request: unknown = JSON.parse(String(body));

    if (!isJsonRecord(request)) {
      return errorResponse({ status: 400, code: 'INVALID_REQUEST' });
    }

    if (route.startsWith('PUT ') && isDefined(storedCompany)) {
      companies.set(storedCompany.id, { ...storedCompany, ...request });

      return jsonResponse({ body: { data: companies.get(storedCompany.id) } });
    }

    if (route === `POST ${COMPANIES_PATH}/search`) {
      const name =
        isJsonRecord(request.filters) && isString(request.filters.name)
          ? request.filters.name.toLowerCase()
          : '';

      return jsonResponse({
        body: {
          data: [...companies.values()].filter((company) =>
            company.name.toLowerCase().includes(name),
          ),
        },
      });
    }

    if (route !== `POST ${COMPANIES_PATH}` || !isNonEmptyString(request.name)) {
      return errorResponse({ status: 400, code: 'MISSING_FIELD' });
    }

    const company = {
      ...request,
      id: `com-created-${companies.size + 1}`,
      name: request.name,
    };

    companies.set(company.id, company);

    return jsonResponse({ body: { data: company } });
  };

  const findPersonByPhoneNumber = (phoneNumber: unknown) =>
    [...people.values()].find(({ numbers }) =>
      numbers.some((number) => number === phoneNumber),
    );

  const answerPeople = ({
    route,
    path,
    body,
  }: {
    route: string;
    path: string;
    body: RequestInit['body'];
  }): Response => {
    const request: unknown = JSON.parse(String(body));

    if (!isJsonRecord(request)) {
      return errorResponse({ status: 400, code: 'INVALID_REQUEST' });
    }

    if (route === `POST ${PEOPLE_PATH}/search`) {
      if (!isJsonRecord(request.filters)) {
        return errorResponse({ status: 400, code: 'MISSING_FIELD' });
      }

      const person = findPersonByPhoneNumber(request.filters.phone_number);

      return jsonResponse({
        body: { data: isDefined(person) ? [person] : [] },
      });
    }

    const numbers = isArray(request.numbers) ? request.numbers : [];
    const { allow_duplicate_number: _allowDuplicateNumber, ...fields } =
      request;

    if (route === `POST ${PEOPLE_PATH}`) {
      if (
        numbers.length === 0 ||
        (!isNonEmptyString(request.name) &&
          !isNonEmptyString(request.last_name))
      ) {
        return errorResponse({ status: 400, code: 'MISSING_FIELD' });
      }

      if (
        !request.allow_duplicate_number &&
        numbers.some((number) => isDefined(findPersonByPhoneNumber(number)))
      ) {
        return errorResponse({ status: 409, code: 'NUMBER_ALREADY_ASSIGNED' });
      }

      createdPeople.count += 1;

      const person = {
        ...fields,
        id: `per-created-${createdPeople.count}`,
        numbers: numbers.filter(isString),
      };

      people.set(person.id, person);

      return jsonResponse({ body: { data: person } });
    }

    const person = people.get(
      decodeURIComponent(path.slice(`${PEOPLE_PATH}/`.length)),
    );

    if (!isDefined(person) || !route.startsWith('PUT ')) {
      return errorResponse({ status: 404, code: 'PERSON_NOT_FOUND' });
    }

    people.set(person.id, {
      ...person,
      ...fields,
      numbers: isArray(request.numbers)
        ? numbers.filter(isString)
        : person.numbers,
    });

    return jsonResponse({ body: { data: people.get(person.id) } });
  };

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

    if (route === `POST ${PERSON_ATTRIBUTES_PATH}`) {
      return createPersonAttribute(body);
    }

    if (path.startsWith(PEOPLE_PATH)) {
      return answerPeople({ route, path, body });
    }

    if (path.startsWith(COMPANIES_PATH)) {
      return answerCompanies({ route, path, body });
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
    addPeople: (peopleToAdd: FakeAlloPerson[]) => {
      for (const person of peopleToAdd) {
        people.set(person.id, person);
      }
    },
    listPeople: () => [...people.values()],
    addCompanies: (companiesToAdd: FakeAlloCompany[]) => {
      for (const company of companiesToAdd) {
        companies.set(company.id, company);
      }
    },
    listCompanies: () => [...companies.values()],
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
