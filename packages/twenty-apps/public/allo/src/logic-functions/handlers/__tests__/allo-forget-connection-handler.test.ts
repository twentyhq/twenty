import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

const mocks = vi.hoisted(() => ({ query: vi.fn() }));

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
  },
}));

const { alloForgetConnectionHandler } =
  await import('src/logic-functions/handlers/allo-forget-connection-handler');

const CONNECTION_ID = 'connection-1';
const OTHER_CONNECTION_ID = 'connection-2';
const RUN_ID = 'run-1';
const KV_ERROR_MESSAGE = 'key-value store unavailable';

const twenty = { fake: createFakeTwenty() };

const toRecordId = (index: number) =>
  `record-${String(index).padStart(3, '0')}`;

const storePushedPerson = ({
  connectedAccountId,
  personId,
}: {
  connectedAccountId: string;
  personId: string;
}) => {
  fakeLogicFunctionSdk.values.set(
    `allo-person-id:${connectedAccountId}:${personId}`,
    `allo-${personId}`,
  );
  fakeLogicFunctionSdk.values.set(
    `allo-person-owner:${connectedAccountId}:allo-${personId}`,
    personId,
  );
};

const storedKeys = () => [...fakeLogicFunctionSdk.values.keys()];

describe('alloForgetConnectionHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    twenty.fake = createFakeTwenty();
    mocks.query.mockReset();
    mocks.query.mockImplementation(twenty.fake.query);
  });

  it('should forget the people of the connection, trashed ones included, and queue the next page after a pause', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: Array.from({ length: 51 }, (_, index) => ({
        id: toRecordId(index),
        ...(index === 0 ? { deletedAt: '2026-12-01T00:00:00.000Z' } : {}),
      })),
    });
    storePushedPerson({
      connectedAccountId: CONNECTION_ID,
      personId: toRecordId(0),
    });
    storePushedPerson({
      connectedAccountId: CONNECTION_ID,
      personId: toRecordId(50),
    });
    storePushedPerson({
      connectedAccountId: OTHER_CONNECTION_ID,
      personId: toRecordId(1),
    });

    await expect(
      alloForgetConnectionHandler({
        connectedAccountId: CONNECTION_ID,
        runId: RUN_ID,
        objectName: 'people',
        page: 1,
      }),
    ).resolves.toEqual({
      success: true,
      recordCount: 50,
      isNextPageQueued: true,
    });
    expect(storedKeys()).toEqual([
      `allo-person-id:${CONNECTION_ID}:${toRecordId(50)}`,
      `allo-person-owner:${CONNECTION_ID}:allo-${toRecordId(50)}`,
      `allo-person-id:${OTHER_CONNECTION_ID}:${toRecordId(1)}`,
      `allo-person-owner:${OTHER_CONNECTION_ID}:allo-${toRecordId(1)}`,
    ]);
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({
        delayMs: 300_000,
        jobs: [
          {
            payload: {
              connectedAccountId: CONNECTION_ID,
              runId: RUN_ID,
              objectName: 'people',
              page: 2,
              after: toRecordId(49),
            },
            jobId: `allo-forget-connection-${RUN_ID}-people-2`,
          },
        ],
      }),
    ]);
  });

  it('should move on to companies after the last page of people', async () => {
    await alloForgetConnectionHandler({
      connectedAccountId: CONNECTION_ID,
      runId: RUN_ID,
      objectName: 'people',
      page: 1,
    });

    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({
        jobs: [
          expect.objectContaining({
            payload: {
              connectedAccountId: CONNECTION_ID,
              runId: RUN_ID,
              objectName: 'companies',
              page: 1,
            },
          }),
        ],
      }),
    ]);
  });

  it('should forget the companies and stop after the last page of companies, keeping the run-once flags so a reconnect does not import again', async () => {
    twenty.fake.seed({
      collection: 'companies',
      records: [{ id: toRecordId(0) }],
    });
    fakeLogicFunctionSdk.values.set(
      `allo-company-id:${CONNECTION_ID}:${toRecordId(0)}`,
      'allo-company-1',
    );
    fakeLogicFunctionSdk.values.set(
      `allo-company-owner:${CONNECTION_ID}:allo-company-1`,
      toRecordId(0),
    );
    fakeLogicFunctionSdk.values.set(`allo-people-sync:${CONNECTION_ID}`, true);

    await expect(
      alloForgetConnectionHandler({
        connectedAccountId: CONNECTION_ID,
        runId: RUN_ID,
        objectName: 'companies',
        page: 1,
      }),
    ).resolves.toEqual({
      success: true,
      recordCount: 1,
      isNextPageQueued: false,
    });
    expect(storedKeys()).toEqual([`allo-people-sync:${CONNECTION_ID}`]);
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
  });

  it('should keep forgetting a disconnected connection, whose key is cleared', async () => {
    fakeLogicFunctionSdk.setConnection({ id: CONNECTION_ID, accessToken: '' });
    twenty.fake.seed({
      collection: 'people',
      records: [{ id: toRecordId(0) }],
    });
    storePushedPerson({
      connectedAccountId: CONNECTION_ID,
      personId: toRecordId(0),
    });

    await alloForgetConnectionHandler({
      connectedAccountId: CONNECTION_ID,
      runId: RUN_ID,
      objectName: 'people',
      page: 1,
    });

    expect(storedKeys()).toEqual([]);
  });

  it('should stop and keep the keys once the connection is reconnected', async () => {
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: 'ak_live_new_key',
    });
    twenty.fake.seed({
      collection: 'people',
      records: [{ id: toRecordId(0) }],
    });
    storePushedPerson({
      connectedAccountId: CONNECTION_ID,
      personId: toRecordId(0),
    });

    await expect(
      alloForgetConnectionHandler({
        connectedAccountId: CONNECTION_ID,
        runId: RUN_ID,
        objectName: 'people',
        page: 1,
      }),
    ).resolves.toEqual({
      success: true,
      recordCount: 0,
      isNextPageQueued: false,
    });
    expect(storedKeys()).toHaveLength(2);
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
  });

  it('should ask for a retry and keep the keys when the connections cannot be listed', async () => {
    fakeLogicFunctionSdk.breakConnectionListing(new Error('server down'));
    twenty.fake.seed({
      collection: 'people',
      records: [{ id: toRecordId(0) }],
    });
    storePushedPerson({
      connectedAccountId: CONNECTION_ID,
      personId: toRecordId(0),
    });

    await expect(
      alloForgetConnectionHandler({
        connectedAccountId: CONNECTION_ID,
        runId: RUN_ID,
        objectName: 'people',
        page: 1,
      }),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
    expect(storedKeys()).toHaveLength(2);
  });

  it('should refuse a job that is not a forget connection page', async () => {
    await expect(
      alloForgetConnectionHandler({
        connectedAccountId: CONNECTION_ID,
        runId: RUN_ID,
        objectName: 'opportunities',
        page: 1,
      }),
    ).resolves.toEqual({
      success: false,
      error: 'Invalid Allo forget connection job',
    });
  });

  it('should ask for a retry when a key cannot be deleted, and finish on the retry', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: [{ id: toRecordId(0) }],
    });
    storePushedPerson({
      connectedAccountId: CONNECTION_ID,
      personId: toRecordId(0),
    });
    fakeLogicFunctionSdk.breakKv({
      operation: 'delete',
      key: `allo-person-id:${CONNECTION_ID}:${toRecordId(0)}`,
      error: new Error(KV_ERROR_MESSAGE),
    });

    await expect(
      alloForgetConnectionHandler({
        connectedAccountId: CONNECTION_ID,
        runId: RUN_ID,
        objectName: 'people',
        page: 1,
      }),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);

    fakeLogicFunctionSdk.repairKv();

    await alloForgetConnectionHandler({
      connectedAccountId: CONNECTION_ID,
      runId: RUN_ID,
      objectName: 'people',
      page: 1,
    });

    expect(storedKeys()).toEqual([]);
  });
});
