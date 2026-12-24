import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ALLO_APPLICATION_VARIABLE_KEYS } from 'src/constants/allo-application-variables.constant';
import { ALLO_PUSH_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import alloPushPeopleOnPersonUpdated from 'src/logic-functions/allo-push-people-on-person-updated';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const { alloPushPeopleHandler } =
  await import('src/logic-functions/handlers/allo-push-people-handler');

const API_KEY = 'ak_live_test_key';
const CONNECTION_ID = 'connection-1';

const buildPerson = (index: number) => ({
  id: `person-${index}`,
  name: { firstName: `Person ${index}`, lastName: 'Doe' },
  jobTitle: null,
  emails: null,
  phones: {
    primaryPhoneCallingCode: '+33',
    primaryPhoneNumber: `61234567${index}`,
    additionalPhones: [],
  },
});

const enqueuedPayloads = () =>
  fakeLogicFunctionSdk.enqueuedJobs.flatMap(({ jobs }) =>
    (jobs ?? []).map(({ payload }) => payload),
  );

describe('allo-push-people-on-person-updated', () => {
  it('should run only when a field Allo shows changes', () => {
    expect(alloPushPeopleOnPersonUpdated.config.eventTriggerSettings).toEqual({
      on: 'recordEvent',
      objectUniversalIdentifier:
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
      action: 'updated',
      watchedFieldUniversalIdentifiers: [
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields.name
          .universalIdentifier,
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields.jobTitle
          .universalIdentifier,
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields.phones
          .universalIdentifier,
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields.emails
          .universalIdentifier,
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields.company
          .universalIdentifier,
      ],
      batchMode: true,
    });
  });
});

describe('alloPushPeopleHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'true');
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should queue, for each Allo connection, the people Allo can take', async () => {
    await expect(
      alloPushPeopleHandler({
        events: [
          { properties: { after: buildPerson(1) } },
          { properties: { after: { ...buildPerson(2), phones: null } } },
        ],
      }),
    ).resolves.toEqual({ scheduledPersonCount: 1 });

    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({
        logicFunctionUniversalIdentifier:
          ALLO_PUSH_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      }),
    ]);
    expect(enqueuedPayloads()).toEqual([
      {
        chainId: expect.any(String),
        connectedAccountId: CONNECTION_ID,
        personIds: ['person-1'],
        attempt: 1,
      },
    ]);
  });

  it('should push through one working connection per Allo team', async () => {
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
      externalAccountId: 'team-1',
      authFailedAt: '2026-12-21T10:00:00.000Z',
    });
    fakeLogicFunctionSdk.setConnection({
      id: 'connection-2',
      accessToken: API_KEY,
      externalAccountId: 'team-1',
    });
    fakeLogicFunctionSdk.setConnection({
      id: 'connection-3',
      accessToken: API_KEY,
      externalAccountId: 'team-2',
    });

    await alloPushPeopleHandler({
      events: [{ properties: { after: buildPerson(1) } }],
    });

    expect(enqueuedPayloads()).toEqual([
      expect.objectContaining({ connectedAccountId: 'connection-2' }),
      expect.objectContaining({ connectedAccountId: 'connection-3' }),
    ]);
  });

  it('should start a single job at once', async () => {
    await alloPushPeopleHandler({
      events: [{ properties: { after: buildPerson(1) } }],
    });

    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.not.objectContaining({ limiter: expect.anything() }),
    ]);
  });

  it('should pace a bulk edit like the first sync', async () => {
    await alloPushPeopleHandler({
      events: Array.from({ length: 51 }, (_, index) => ({
        properties: { after: buildPerson(index) },
      })),
    });

    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({
        limiter: { max: 1, durationMs: 20_000 },
        jobs: [expect.anything(), expect.anything()],
      }),
    ]);
  });

  it('should queue nobody while the contact sync is off', async () => {
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'false');

    await expect(
      alloPushPeopleHandler({
        events: [{ properties: { after: buildPerson(1) } }],
      }),
    ).resolves.toEqual({ scheduledPersonCount: 0 });
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
  });
});
