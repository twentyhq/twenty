import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { AlloPersonPushService } from 'src/logic-functions/services/allo-person-push.service';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const API_KEY = 'ak_live_test_key';
const CONNECTION_ID = 'connection-1';
const PERSON_ID = 'person-1';
const PERSON_KEY = `allo-person-id:${CONNECTION_ID}:${PERSON_ID}`;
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

const pushPerson = () =>
  new AlloPersonPushService({
    connectedAccountId: CONNECTION_ID,
    alloApiService: new AlloApiService(API_KEY),
  }).pushPersonOrThrow({ personId: PERSON_ID, person: PERSON });

describe('AlloPersonPushService', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    vi.stubGlobal('fetch', allo.fake.fetch);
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
    expect(fakeLogicFunctionSdk.values.get(PERSON_KEY)).toBe('per-created-1');
  });

  it('should take over the Allo person who already has the number', async () => {
    allo.fake.addPeople([
      { id: 'per-saved-in-allo', name: 'J', numbers: [PHONE_NUMBER] },
    ]);

    await expect(pushPerson()).resolves.toBe('adopted');

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ id: 'per-saved-in-allo', name: 'Jane' }),
    ]);
    expect(fakeLogicFunctionSdk.values.get(PERSON_KEY)).toBe(
      'per-saved-in-allo',
    );
  });

  it('should create the person again when the Allo person was deleted', async () => {
    fakeLogicFunctionSdk.values.set(PERSON_KEY, 'per-deleted');

    await expect(pushPerson()).resolves.toBe('created');

    expect(fakeLogicFunctionSdk.values.get(PERSON_KEY)).toBe('per-created-1');
  });

  it('should give a shared number its own Allo person when another Twenty person has it', async () => {
    allo.fake.addPeople([
      { id: 'per-switchboard', name: 'Reception', numbers: [PHONE_NUMBER] },
    ]);
    fakeLogicFunctionSdk.values.set(
      `allo-person-owner:${CONNECTION_ID}:per-switchboard`,
      'person-reception',
    );

    await expect(pushPerson()).resolves.toBe('created');

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ id: 'per-switchboard', name: 'Reception' }),
      expect.objectContaining({ id: 'per-created-1', name: 'Jane' }),
    ]);
    expect(fakeLogicFunctionSdk.values.get(PERSON_KEY)).toBe('per-created-1');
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
    expect(fakeLogicFunctionSdk.values.has(PERSON_KEY)).toBe(false);
  });
});
