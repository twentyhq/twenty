import { type CoreApiClient } from 'twenty-client-sdk/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { ALLO_APPLICATION_VARIABLE_KEYS } from 'src/constants/allo-application-variables.constant';
import {
  ALLO_PUSH_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

const mocks = vi.hoisted(() => ({ coreApiClient: vi.fn(), query: vi.fn() }));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    constructor(options: ConstructorParameters<typeof CoreApiClient>[0]) {
      mocks.coreApiClient(options);
    }
    query = mocks.query;
  },
}));

const { alloSyncPeopleHandler } =
  await import('src/logic-functions/handlers/allo-sync-people-handler');

const CONNECTION_ID = 'connection-1';
const RUN_ID = 'run-1';
const RUN_KEY = `allo-people-sync:${CONNECTION_ID}`;

const buildPerson = ({
  index,
  primaryPhoneNumber,
}: {
  index: number;
  primaryPhoneNumber: string;
}) => ({
  id: `person-${String(index).padStart(3, '0')}`,
  phones: { primaryPhoneNumber, primaryPhoneCallingCode: '+33' },
});

const twenty = { fake: createFakeTwenty() };

const enqueuedJobsOf = (logicFunctionUniversalIdentifier: string) =>
  fakeLogicFunctionSdk.enqueuedJobs.filter(
    (enqueued) =>
      enqueued.logicFunctionUniversalIdentifier ===
      logicFunctionUniversalIdentifier,
  );

const pushedPersonIds = () =>
  enqueuedJobsOf(ALLO_PUSH_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER).flatMap(
    ({ jobs }) => (jobs ?? []).map(({ payload }) => payload?.personIds),
  );

describe('alloSyncPeopleHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'true');
    fakeLogicFunctionSdk.values.set(RUN_KEY, RUN_ID);
    twenty.fake = createFakeTwenty();
    mocks.coreApiClient.mockReset();
    mocks.query.mockReset();
    mocks.query.mockImplementation(twenty.fake.query);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('should queue the people with a phone number on one page and the next page after a pause', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: [
        ...Array.from({ length: 51 }, (_, index) =>
          buildPerson({ index, primaryPhoneNumber: '612345678' }),
        ),
        buildPerson({ index: 900, primaryPhoneNumber: '' }),
      ],
    });

    await expect(
      alloSyncPeopleHandler({
        connectedAccountId: CONNECTION_ID,
        runId: RUN_ID,
        page: 1,
      }),
    ).resolves.toEqual({
      success: true,
      queuedPersonCount: 50,
      isNextPageQueued: true,
    });
    expect(pushedPersonIds()).toEqual([
      Array.from(
        { length: 50 },
        (_, index) => buildPerson({ index, primaryPhoneNumber: '' }).id,
      ),
    ]);
    expect(
      enqueuedJobsOf(ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER),
    ).toEqual([
      expect.objectContaining({
        delayMs: 20_000,
        jobs: [
          {
            payload: {
              connectedAccountId: CONNECTION_ID,
              runId: RUN_ID,
              page: 2,
              after: 'person-049',
            },
            jobId: `allo-sync-people-${RUN_ID}-2`,
          },
        ],
      }),
    ]);
  });

  it('should find people as the app, whatever the person who started it can see', async () => {
    await alloSyncPeopleHandler({
      connectedAccountId: CONNECTION_ID,
      runId: RUN_ID,
      page: 1,
    });

    expect(mocks.coreApiClient).toHaveBeenCalledExactlyOnceWith({
      runAs: 'application',
    });
  });

  it('should stop after the last page', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: [
        buildPerson({ index: 49, primaryPhoneNumber: '612345678' }),
        buildPerson({ index: 50, primaryPhoneNumber: '612345678' }),
      ],
    });

    await expect(
      alloSyncPeopleHandler({
        connectedAccountId: CONNECTION_ID,
        runId: RUN_ID,
        page: 2,
        after: 'person-049',
      }),
    ).resolves.toEqual({
      success: true,
      queuedPersonCount: 1,
      isNextPageQueued: false,
    });
    expect(pushedPersonIds()).toEqual([['person-050']]);
    expect(
      enqueuedJobsOf(ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER),
    ).toEqual([]);
  });

  it('should queue a person whose only number is an additional phone', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: [
        {
          id: 'person-additional',
          phones: {
            primaryPhoneNumber: '',
            additionalPhones: [{ number: '612345678', callingCode: '+33' }],
          },
        },
      ],
    });

    await alloSyncPeopleHandler({
      connectedAccountId: CONNECTION_ID,
      runId: RUN_ID,
      page: 1,
    });

    expect(pushedPersonIds()).toEqual([['person-additional']]);
  });

  it('should queue nothing when no one has a phone number', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: [buildPerson({ index: 1, primaryPhoneNumber: '' })],
    });
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    await alloSyncPeopleHandler({
      connectedAccountId: CONNECTION_ID,
      runId: RUN_ID,
      page: 1,
    });

    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
    expect(log).toHaveBeenCalledExactlyOnceWith(
      `[allo] Contact sync page 1 (last): 0 people with a phone number queued for Allo connection ${CONNECTION_ID}`,
    );
  });

  it('should ask Twenty to retry when people cannot be read', async () => {
    mocks.query.mockRejectedValue(new Error('core api unavailable'));

    await expect(
      alloSyncPeopleHandler({
        connectedAccountId: CONNECTION_ID,
        runId: RUN_ID,
        page: 1,
      }),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it('should refuse an invalid job', async () => {
    await expect(
      alloSyncPeopleHandler({
        connectedAccountId: CONNECTION_ID,
        runId: RUN_ID,
        page: 0,
      }),
    ).resolves.toEqual({
      success: false,
      error: 'Invalid Allo people sync job',
    });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'the contact sync was turned off',
      isEnabled: 'false',
      latestRunId: RUN_ID,
    },
    { name: 'a newer run started', isEnabled: 'true', latestRunId: 'run-2' },
  ])('should queue nobody once $name', async ({ isEnabled, latestRunId }) => {
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, isEnabled);
    fakeLogicFunctionSdk.values.set(RUN_KEY, latestRunId);
    twenty.fake.seed({
      collection: 'people',
      records: [buildPerson({ index: 1, primaryPhoneNumber: '612345678' })],
    });

    await expect(
      alloSyncPeopleHandler({
        connectedAccountId: CONNECTION_ID,
        runId: RUN_ID,
        page: 1,
      }),
    ).resolves.toEqual({
      success: true,
      queuedPersonCount: 0,
      isNextPageQueued: false,
    });
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
  });
});
