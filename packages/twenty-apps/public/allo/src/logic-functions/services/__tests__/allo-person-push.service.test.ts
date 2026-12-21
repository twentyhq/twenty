import { isString } from '@sniptt/guards';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { AlloPersonPushService } from 'src/logic-functions/services/allo-person-push.service';

const mocks = vi.hoisted(() => ({ query: vi.fn(), mutation: vi.fn() }));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class CoreApiClient {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

const API_KEY = 'ak_live_test_key';
const PERSON_ID = 'person-1';
const PHONE_NUMBER = '+33612345678';
const PERSON = {
  firstName: 'Jane',
  lastName: 'Doe',
  jobTitle: null,
  phoneNumbers: [PHONE_NUMBER],
  emails: [],
  alloCompanyId: null,
};

const allo = { fake: createFakeAllo() };
const twenty = { fake: createFakeTwenty() };

const savedAlloContactId = (): string | null => {
  const alloContactId = twenty.fake
    .list('people')
    .find(({ id }) => id === PERSON_ID)?.alloContactId;

  return isString(alloContactId) ? alloContactId : null;
};

const createPersonPushService = () =>
  new AlloPersonPushService({ alloApiService: new AlloApiService(API_KEY) });

const pushPerson = async () => {
  const personPushService = createPersonPushService();
  const outcome = await personPushService.pushPersonOrThrow({
    personId: PERSON_ID,
    alloContactId: savedAlloContactId(),
    person: PERSON,
  });

  await personPushService.saveAlloContactIdsOrThrow();

  return outcome;
};

describe('AlloPersonPushService', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    vi.stubGlobal('fetch', allo.fake.fetch);
    twenty.fake = createFakeTwenty();
    twenty.fake.seed({
      collection: 'people',
      records: [{ id: PERSON_ID }, { id: 'person-reception' }],
    });
    mocks.query.mockImplementation(twenty.fake.query);
    mocks.mutation.mockImplementation(twenty.fake.mutation);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should create the Allo person once, then update it', async () => {
    await expect(pushPerson()).resolves.toBe('created');
    await expect(pushPerson()).resolves.toBe('updated');

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ id: 'per-created-1', name: 'Jane' }),
    ]);
    expect(savedAlloContactId()).toBe('per-created-1');
  });

  it('should take over the Allo person who already has the number', async () => {
    allo.fake.addPeople([
      { id: 'per-saved-in-allo', name: 'J', numbers: [PHONE_NUMBER] },
    ]);

    await expect(pushPerson()).resolves.toBe('adopted');

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ id: 'per-saved-in-allo', name: 'Jane' }),
    ]);
    expect(savedAlloContactId()).toBe('per-saved-in-allo');
  });

  it('should create the person again when the Allo person was deleted', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: [{ id: PERSON_ID, alloContactId: 'per-deleted' }],
    });

    await expect(pushPerson()).resolves.toBe('created');

    expect(savedAlloContactId()).toBe('per-created-1');
  });

  it('should give a shared number its own Allo person when another Twenty person has it', async () => {
    allo.fake.addPeople([
      { id: 'per-switchboard', name: 'Reception', numbers: [PHONE_NUMBER] },
    ]);
    twenty.fake.seed({
      collection: 'people',
      records: [{ id: 'person-reception', alloContactId: 'per-switchboard' }],
    });

    await expect(pushPerson()).resolves.toBe('created');

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ id: 'per-switchboard', name: 'Reception' }),
      expect.objectContaining({ id: 'per-created-1', name: 'Jane' }),
    ]);
    expect(savedAlloContactId()).toBe('per-created-1');
  });

  it('should not take over the Allo person of a person in the trash', async () => {
    allo.fake.addPeople([
      { id: 'per-switchboard', name: 'Reception', numbers: [PHONE_NUMBER] },
    ]);
    twenty.fake.seed({
      collection: 'people',
      records: [
        {
          id: 'person-reception',
          alloContactId: 'per-switchboard',
          deletedAt: '2026-12-21T10:00:00.000Z',
        },
      ],
    });

    await expect(pushPerson()).resolves.toBe('created');
    expect(savedAlloContactId()).toBe('per-created-1');
  });

  it('should take over the Allo person it created when saving its id failed', async () => {
    twenty.fake.runBeforeNextMutation({
      mutationName: 'createPeople',
      run: () => {
        throw new Error('Twenty is unavailable');
      },
    });

    await expect(pushPerson()).rejects.toThrow('Twenty is unavailable');
    await expect(pushPerson()).resolves.toBe('adopted');

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ id: 'per-created-1' }),
    ]);
    expect(savedAlloContactId()).toBe('per-created-1');
  });

  it('should not give two people of one job the same Allo person', async () => {
    const personPushService = createPersonPushService();

    await expect(
      personPushService.pushPersonOrThrow({
        personId: 'person-reception',
        alloContactId: null,
        person: PERSON,
      }),
    ).resolves.toBe('created');
    await expect(
      personPushService.pushPersonOrThrow({
        personId: PERSON_ID,
        alloContactId: null,
        person: PERSON,
      }),
    ).resolves.toBe('created');
    await personPushService.saveAlloContactIdsOrThrow();

    expect(
      twenty.fake.list('people').map(({ id, alloContactId }) => ({
        id,
        alloContactId,
      })),
    ).toEqual([
      { id: PERSON_ID, alloContactId: 'per-created-2' },
      { id: 'person-reception', alloContactId: 'per-created-1' },
    ]);
  });

  it('should leave a person trashed during the push in the trash', async () => {
    const personPushService = createPersonPushService();

    await personPushService.pushPersonOrThrow({
      personId: PERSON_ID,
      alloContactId: null,
      person: PERSON,
    });
    twenty.fake.seed({
      collection: 'people',
      records: [{ id: PERSON_ID, deletedAt: '2026-12-21T10:00:00.000Z' }],
    });
    await personPushService.saveAlloContactIdsOrThrow();

    expect(twenty.fake.list('people')).toContainEqual({
      id: PERSON_ID,
      deletedAt: '2026-12-21T10:00:00.000Z',
    });
  });

  it('should not save a contact another job saved on another person meanwhile', async () => {
    const personPushService = createPersonPushService();

    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await personPushService.pushPersonOrThrow({
      personId: PERSON_ID,
      alloContactId: null,
      person: PERSON,
    });
    twenty.fake.seed({
      collection: 'people',
      records: [{ id: 'person-reception', alloContactId: 'per-created-1' }],
    });
    await personPushService.saveAlloContactIdsOrThrow();

    expect(savedAlloContactId()).toBeNull();
  });

  it('should leave other conflicts to the caller', async () => {
    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/people',
      respond: () =>
        Response.json(
          { error: { code: 'OTHER_TRANSACTION_IN_PROGRESS' } },
          { status: 409 },
        ),
    });

    await expect(pushPerson()).rejects.toMatchObject({
      status: 409,
      code: 'OTHER_TRANSACTION_IN_PROGRESS',
    });
    expect(savedAlloContactId()).toBeNull();
  });
});
