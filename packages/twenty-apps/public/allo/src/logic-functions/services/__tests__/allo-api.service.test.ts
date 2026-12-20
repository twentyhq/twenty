import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloInvalidResponseError } from 'src/logic-functions/types/allo-invalid-response-error';
import { AlloUnreachableError } from 'src/logic-functions/types/allo-unreachable-error';

const API_KEY = 'ak_live_test_key';
const ALLO_API_BASE_URL = 'https://api.withallo.com';
const API_KEY_INFO_PATH = '/v2/api/me';
const WEBHOOKS_PATH = '/v2/api/webhooks';
const SCOPES = ['WEBHOOKS_READ_WRITE'];
const TEAM = { id: 'team-1', name: 'Acme Sales' };
const TOPICS = ['call.completed'];
const WEBHOOK_ID = 'ep_1';
const DISABLED_WEBHOOK_ID = 'ep_2';
const INSUFFICIENT_SCOPE_CODE = 'API_KEY_INSUFFICIENT_SCOPE';
const WEBHOOK_URL =
  'https://acme.withtwenty.com/webhook/allo?connectionId=connection-1';

const CREATED_AT = '2026-04-21T14:30:00Z';
const LISTED_WEBHOOK = {
  id: WEBHOOK_ID,
  url: WEBHOOK_URL,
  topics: TOPICS,
  enabled: true,
  created_at: CREATED_AT,
};

const SIGNING_SECRET = 'whsec_1';
const STORED_WEBHOOK = {
  id: WEBHOOK_ID,
  url: WEBHOOK_URL,
  enabled: true,
  signing_secret: SIGNING_SECRET,
};

const PHONE_NUMBER = '+33612345678';
const PERSON = {
  firstName: 'Jane',
  lastName: 'Doe',
  jobTitle: 'CEO',
  phoneNumbers: [PHONE_NUMBER],
  emails: ['jane@acme.com'],
  alloCompanyId: 'com-acme',
};
const ALLO_PERSON_FIELDS = {
  name: 'Jane',
  last_name: 'Doe',
  job_title: 'CEO',
  numbers: [PHONE_NUMBER],
  emails: ['jane@acme.com'],
  company_id: 'com-acme',
};

const allo = { fake: createFakeAllo() };

const getApiKeyInfoError = () =>
  new AlloApiService(API_KEY)
    .getApiKeyInfoOrThrow()
    .catch((error: unknown) => error);

const answerApiKeyInfo = (respond: () => Response | Promise<Response>) =>
  allo.fake.answer({ method: 'GET', path: API_KEY_INFO_PATH, respond });

const buildErroringBody = () =>
  new ReadableStream({
    start: (controller) =>
      controller.error(
        new DOMException('The operation was aborted', 'TimeoutError'),
      ),
  });

describe('AlloApiService', () => {
  beforeEach(() => {
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: SCOPES, team: TEAM });
    vi.stubGlobal('fetch', allo.fake.fetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should send the key with the Api-Key scheme and read the data envelope', async () => {
    await expect(
      new AlloApiService(API_KEY).getApiKeyInfoOrThrow(),
    ).resolves.toEqual({ scopes: SCOPES, team: TEAM });
  });

  it('should put a timeout on every request to Allo', async () => {
    const fetchSpy = vi.fn(allo.fake.fetch);

    vi.stubGlobal('fetch', fetchSpy);

    await new AlloApiService(API_KEY).getApiKeyInfoOrThrow();

    expect(fetchSpy).toHaveBeenCalledExactlyOnceWith(
      `${ALLO_API_BASE_URL}${API_KEY_INFO_PATH}`,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it.each([
    {
      name: 'the Allo error code',
      body: () => JSON.stringify({ error: { code: INSUFFICIENT_SCOPE_CODE } }),
      expectedCode: INSUFFICIENT_SCOPE_CODE,
    },
    {
      name: 'no code when the error body cannot be read',
      body: buildErroringBody,
      expectedCode: null,
    },
  ])('should surface $name without the key', async ({ body, expectedCode }) => {
    const status = 403;

    answerApiKeyInfo(() => new Response(body(), { status }));

    const error = await getApiKeyInfoError();

    expect(error).toEqual(
      new AlloApiError({
        method: 'GET',
        path: API_KEY_INFO_PATH,
        status,
        code: expectedCode,
      }),
    );
    expect(String(error)).not.toContain(API_KEY);
  });

  it.each([
    {
      name: 'a success body that is not JSON as an unexpected response',
      respond: () => new Response('<html>'),
      expectedErrorClass: AlloInvalidResponseError,
    },
    {
      name: 'a success body that is not an envelope as an unexpected response',
      respond: () => Response.json([]),
      expectedErrorClass: AlloInvalidResponseError,
    },
    {
      name: 'a body cut off while reading as unreachable',
      respond: () => new Response(buildErroringBody()),
      expectedErrorClass: AlloUnreachableError,
    },
    {
      name: 'a request that never reached Allo as unreachable',
      respond: () => Promise.reject(new TypeError('fetch failed')),
      expectedErrorClass: AlloUnreachableError,
    },
  ])('should report $name', async ({ respond, expectedErrorClass }) => {
    answerApiKeyInfo(respond);

    const error = await getApiKeyInfoError();

    expect(error).toBeInstanceOf(expectedErrorClass);
    expect(String(error)).not.toContain(API_KEY);
  });

  it('should create a webhook and return the secret Allo shows only once', async () => {
    const fetchSpy = vi.fn(allo.fake.fetch);

    vi.stubGlobal('fetch', fetchSpy);

    await expect(
      new AlloApiService(API_KEY).createWebhookOrThrow({
        url: WEBHOOK_URL,
        topics: TOPICS,
      }),
    ).resolves.toEqual({
      id: 'ep_created_1',
      signingSecret: 'whsec_created_1',
    });
    expect(fetchSpy).toHaveBeenCalledExactlyOnceWith(
      `${ALLO_API_BASE_URL}${WEBHOOKS_PATH}`,
      expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      }),
    );
    expect(allo.fake.listWebhooks()).toEqual([
      expect.objectContaining({ url: WEBHOOK_URL, topics: TOPICS }),
    ]);
  });

  it('should refuse a created webhook without a signing secret', async () => {
    allo.fake.answer({
      method: 'POST',
      path: WEBHOOKS_PATH,
      respond: () =>
        Response.json({ data: { id: WEBHOOK_ID } }, { status: 201 }),
    });

    await expect(
      new AlloApiService(API_KEY).createWebhookOrThrow({
        url: WEBHOOK_URL,
        topics: TOPICS,
      }),
    ).rejects.toBeInstanceOf(AlloInvalidResponseError);
  });

  it('should create an Allo person and return its id', async () => {
    await expect(
      new AlloApiService(API_KEY).createPersonOrThrow({
        person: PERSON,
        shouldAllowDuplicateNumber: false,
      }),
    ).resolves.toBe('per-created-1');
    expect(allo.fake.listPeople()).toEqual([
      { id: 'per-created-1', ...ALLO_PERSON_FIELDS },
    ]);
  });

  it('should surface the conflict when another Allo person has the number', async () => {
    allo.fake.addPeople([{ id: 'per-existing', numbers: [PHONE_NUMBER] }]);

    await expect(
      new AlloApiService(API_KEY).createPersonOrThrow({
        person: PERSON,
        shouldAllowDuplicateNumber: false,
      }),
    ).rejects.toMatchObject({ status: 409, code: 'NUMBER_ALREADY_ASSIGNED' });
  });

  it('should replace the fields of an Allo person, clearing the empty ones', async () => {
    allo.fake.addPeople([
      {
        id: 'per-existing',
        name: 'Old',
        job_title: 'CTO',
        numbers: ['+14155550100'],
      },
    ]);

    await new AlloApiService(API_KEY).updatePersonOrThrow({
      personId: 'per-existing',
      person: { ...PERSON, jobTitle: null },
    });

    expect(allo.fake.listPeople()).toEqual([
      { id: 'per-existing', ...ALLO_PERSON_FIELDS, job_title: null },
    ]);
  });

  it.each([
    {
      name: 'the id of the person',
      people: [{ id: 'per-existing', numbers: [PHONE_NUMBER] }],
      expected: 'per-existing',
    },
    { name: 'null when no person', people: [], expected: null },
  ])(
    'should find $name who has a phone number',
    async ({ people, expected }) => {
      allo.fake.addPeople(people);

      await expect(
        new AlloApiService(API_KEY).findPersonIdByPhoneNumberOrThrow(
          PHONE_NUMBER,
        ),
      ).resolves.toBe(expected);
    },
  );

  it('should refuse a person search result without an id', async () => {
    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/people/search',
      respond: () => Response.json({ data: [{ name: 'Jane' }] }),
    });

    await expect(
      new AlloApiService(API_KEY).findPersonIdByPhoneNumberOrThrow(
        PHONE_NUMBER,
      ),
    ).rejects.toBeInstanceOf(AlloInvalidResponseError);
  });

  it('should list webhooks with whether each one is enabled', async () => {
    allo.fake.addWebhooks([
      {
        id: WEBHOOK_ID,
        url: WEBHOOK_URL,
        topics: TOPICS,
        enabled: true,
        signing_secret: 'whsec_enabled',
        created_at: CREATED_AT,
      },
      {
        id: DISABLED_WEBHOOK_ID,
        url: WEBHOOK_URL,
        topics: TOPICS,
        enabled: false,
        signing_secret: 'whsec_disabled',
        created_at: null,
      },
    ]);

    await expect(
      new AlloApiService(API_KEY).listWebhooksOrThrow(),
    ).resolves.toEqual([
      {
        id: WEBHOOK_ID,
        url: WEBHOOK_URL,
        topics: TOPICS,
        isEnabled: true,
        createdAt: CREATED_AT,
      },
      {
        id: DISABLED_WEBHOOK_ID,
        url: WEBHOOK_URL,
        topics: TOPICS,
        isEnabled: false,
        createdAt: null,
      },
    ]);
  });

  it.each([
    {
      name: 'does not say whether it is enabled',
      webhook: { ...LISTED_WEBHOOK, enabled: undefined },
    },
    {
      name: 'has no id',
      webhook: { ...LISTED_WEBHOOK, id: undefined },
    },
    {
      name: 'has topics that are not strings',
      webhook: { ...LISTED_WEBHOOK, topics: [1] },
    },
    {
      name: 'has no creation date',
      webhook: { ...LISTED_WEBHOOK, created_at: undefined },
    },
    {
      name: 'has a creation date that is not a date',
      webhook: { ...LISTED_WEBHOOK, created_at: 'yesterday' },
    },
  ])('should refuse a listed webhook that $name', async ({ webhook }) => {
    allo.fake.answer({
      method: 'GET',
      path: WEBHOOKS_PATH,
      respond: () => Response.json({ data: [webhook] }),
    });

    await expect(
      new AlloApiService(API_KEY).listWebhooksOrThrow(),
    ).rejects.toBeInstanceOf(AlloInvalidResponseError);
  });

  it('should read the signing secret of one webhook by its id', async () => {
    const fetchSpy = vi.fn(allo.fake.fetch);

    vi.stubGlobal('fetch', fetchSpy);
    allo.fake.addWebhooks([STORED_WEBHOOK]);

    await expect(
      new AlloApiService(API_KEY).getWebhookSigningSecretOrThrow(WEBHOOK_ID),
    ).resolves.toBe(SIGNING_SECRET);
    expect(fetchSpy).toHaveBeenCalledExactlyOnceWith(
      `${ALLO_API_BASE_URL}${WEBHOOKS_PATH}/${WEBHOOK_ID}`,
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('should refuse a webhook read without a signing secret', async () => {
    allo.fake.addWebhooks([{ ...STORED_WEBHOOK, signing_secret: null }]);

    await expect(
      new AlloApiService(API_KEY).getWebhookSigningSecretOrThrow(WEBHOOK_ID),
    ).rejects.toBeInstanceOf(AlloInvalidResponseError);
  });

  it('should delete webhooks, counting one already gone as deleted', async () => {
    allo.fake.addWebhooks([STORED_WEBHOOK]);

    await expect(
      new AlloApiService(API_KEY).deleteWebhooksOrThrow([
        'ep_gone',
        WEBHOOK_ID,
      ]),
    ).resolves.toBeUndefined();
    expect(allo.fake.listWebhooks()).toEqual([]);
  });

  it('should stop deleting at a failure other than a webhook already gone', async () => {
    allo.fake.answer({
      method: 'DELETE',
      path: `${WEBHOOKS_PATH}/ep_broken`,
      respond: () => new Response(null, { status: 500 }),
    });

    allo.fake.addWebhooks([STORED_WEBHOOK]);

    await expect(
      new AlloApiService(API_KEY).deleteWebhooksOrThrow([
        'ep_broken',
        WEBHOOK_ID,
      ]),
    ).rejects.toBeInstanceOf(AlloApiError);
    expect(allo.fake.listWebhooks()).toEqual([
      expect.objectContaining({ id: WEBHOOK_ID }),
    ]);
  });
});
