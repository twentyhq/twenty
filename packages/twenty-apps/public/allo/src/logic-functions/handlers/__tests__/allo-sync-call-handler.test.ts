import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';
import { describe, expect, it, vi } from 'vitest';

import { alloSyncCallHandler } from 'src/logic-functions/handlers/allo-sync-call-handler';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type AlloSyncCallPayload } from 'src/logic-functions/types/allo-sync-call-payload.type';
import { computeAlloCallId } from 'src/logic-functions/utils/compute-allo-call-id.util';

const CONNECTION_ID = 'c0a9a7a4-4f9e-4f43-9d6c-0b6f3d1d2e11';

const CALL: AlloCallCompletedEvent = {
  id: 'cll_1',
  startDate: '2026-12-09T09:00:00.000Z',
  type: 'OUTBOUND',
  result: 'ANSWERED',
  fromNumber: '+33112345678',
  fromName: 'Acme',
  toNumber: '+33612345678',
  toName: 'Marie Dupont',
  lengthInMinutes: 2,
  userEmail: 'john@acme.com',
};

type StoredRecord = { id: string; deletedAt?: string } & Record<
  string,
  unknown
>;

type RecordFilter = {
  id?: { eq?: string; in?: string[] };
  callId?: { eq: string };
  deletedAt?: { is: 'NOT_NULL' };
};

type FakeRequest = Record<
  string,
  { __args: { filter?: RecordFilter; id?: string; data?: unknown } }
>;

const COLLECTIONS = ['calls', 'callParticipants', 'callTargets'] as const;

const COLLECTION_BY_CREATE_MUTATION: Record<string, string> = {
  createCall: 'calls',
  createCallParticipants: 'callParticipants',
  createCallTargets: 'callTargets',
};

// Like Twenty's core API: records persist across runs and deleted ones match only a deletedAt filter
const createFakeCoreApiClient = () => {
  const tables = new Map(
    COLLECTIONS.map((name) => [name, new Map<string, StoredRecord>()]),
  );
  const outage = { isDown: false };

  const getTableOrThrow = (name: string) => {
    const table = tables.get(name as (typeof COLLECTIONS)[number]);

    if (!isDefined(table)) {
      throw new Error(`Unexpected collection ${name}`);
    }

    return table;
  };

  const matches = (record: StoredRecord, filter: RecordFilter = {}) =>
    isDefined(filter.deletedAt) === isDefined(record.deletedAt) &&
    (!isDefined(filter.id?.eq) || record.id === filter.id.eq) &&
    (!isDefined(filter.id?.in) || filter.id.in.includes(record.id)) &&
    (!isDefined(filter.callId) || record.callId === filter.callId.eq);

  const assertUp = () => {
    if (outage.isDown) {
      throw new Error('Twenty API unavailable (503)');
    }
  };

  const query = vi.fn(async (request: FakeRequest) => {
    assertUp();

    const [[name, { __args }]] = Object.entries(request);

    if (name === 'people') {
      return {
        people: {
          edges: [],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      };
    }

    if (name === 'workspaceMembers') {
      return { workspaceMembers: { edges: [{ node: { id: 'member-john' } }] } };
    }

    const nodes = [...getTableOrThrow(name).values()].filter((record) =>
      matches(record, __args.filter),
    );

    return { [name]: { edges: nodes.map((node) => ({ node })) } };
  });

  const mutation = vi.fn(async (request: FakeRequest) => {
    assertUp();

    const [[name, { __args }]] = Object.entries(request);

    if (name === 'updateCall' && isDefined(__args.id)) {
      const table = getTableOrThrow('calls');
      const existing = table.get(__args.id);

      table.set(__args.id, { ...existing, ...(__args.data as StoredRecord) });

      return {};
    }

    const table = getTableOrThrow(COLLECTION_BY_CREATE_MUTATION[name] ?? name);
    const records = (
      Array.isArray(__args.data) ? __args.data : [__args.data]
    ) as StoredRecord[];

    records.forEach((record) => table.set(record.id, record));

    return {};
  });

  return { coreApiClient: { query, mutation }, tables, outage };
};

const buildPayload = (
  delayedAttemptCount: number = 0,
): AlloSyncCallPayload => ({
  connectedAccountId: CONNECTION_ID,
  call: CALL,
  delayedAttemptCount,
});

const runSync = ({
  fakeCoreApi = createFakeCoreApiClient(),
  payload = buildPayload(),
  applicationId = 'application-1',
}: {
  fakeCoreApi?: ReturnType<typeof createFakeCoreApiClient>;
  payload?: AlloSyncCallPayload;
  applicationId?: string;
} = {}) =>
  alloSyncCallHandler({
    payload,
    applicationId,
    coreApiClient: fakeCoreApi.coreApiClient,
  });

describe('alloSyncCallHandler', () => {
  it('should write the call and its two participants', async () => {
    const fakeCoreApi = createFakeCoreApiClient();

    await expect(runSync({ fakeCoreApi })).resolves.toEqual({
      success: true,
      outcome: 'CREATED',
      createdParticipantCount: 2,
      createdTargetCount: 0,
    });
    expect(
      fakeCoreApi.tables.get('calls')?.has(computeAlloCallId('cll_1')),
    ).toBe(true);
    expect(fakeCoreApi.tables.get('callParticipants')?.size).toBe(2);
  });

  it('should change nothing when a later attempt finds the call already written', async () => {
    const fakeCoreApi = createFakeCoreApiClient();

    await runSync({ fakeCoreApi });

    const snapshot = structuredClone([...fakeCoreApi.tables]);

    await expect(
      runSync({ fakeCoreApi, payload: buildPayload(2) }),
    ).resolves.toEqual({
      success: true,
      outcome: 'UPDATED',
      createdParticipantCount: 0,
      createdTargetCount: 0,
    });
    expect([...fakeCoreApi.tables]).toEqual(snapshot);
  });

  it('should ask the queue for a retry when Twenty cannot save the call', async () => {
    const fakeCoreApi = createFakeCoreApiClient();

    fakeCoreApi.outage.isDown = true;

    await expect(runSync({ fakeCoreApi })).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it('should fail loudly when the runtime gives no application id', async () => {
    const fakeCoreApi = createFakeCoreApiClient();

    await expect(runSync({ fakeCoreApi, applicationId: '' })).rejects.toThrow(
      'APPLICATION_ID',
    );
    expect(fakeCoreApi.coreApiClient.mutation).not.toHaveBeenCalled();
  });
});
