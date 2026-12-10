import { isDefined } from 'twenty-sdk/utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  mutation: vi.fn(),
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class CoreApiClient {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

const { AlloCallSyncService } =
  await import('src/logic-functions/services/allo-call-sync.service');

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
};

const CALL_ID = computeAlloRecordId('call:cll_1');

type StoredCall = { state: 'MISSING' | 'LIVE' | 'TRASHED' };

const storedCall: StoredCall = { state: 'MISSING' };

// Twenty hides trashed records unless the filter asks for deletedAt
const answerCallLookup = async ({
  calls,
}: {
  calls: { __args: { filter: { deletedAt?: unknown } } };
}) => {
  const isTrashLookup = isDefined(calls.__args.filter.deletedAt);
  const isMatching = isTrashLookup
    ? storedCall.state === 'TRASHED'
    : storedCall.state === 'LIVE';

  return { calls: { edges: isMatching ? [{ node: { id: CALL_ID } }] : [] } };
};

const expectedUpdate = {
  updateCall: {
    __args: {
      id: CALL_ID,
      data: expect.objectContaining({ externalId: 'cll_1' }),
    },
    id: true,
  },
};

describe('AlloCallSyncService', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('APPLICATION_ID', 'application-1');
    storedCall.state = 'MISSING';
    mocks.query.mockImplementation(answerCallLookup);
    mocks.mutation.mockResolvedValue({});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should create the call with a deterministic id', async () => {
    await expect(
      new AlloCallSyncService().syncCallOrThrow(CALL),
    ).resolves.toEqual({ outcome: 'CREATED' });
    expect(mocks.mutation).toHaveBeenCalledExactlyOnceWith({
      createCall: {
        __args: {
          data: {
            id: CALL_ID,
            title: 'Call with Marie Dupont',
            direction: 'OUTBOUND',
            status: 'ANSWERED',
            startedAt: '2026-12-09T09:00:00.000Z',
            answeredAt: null,
            endedAt: '2026-12-09T09:02:00.000Z',
            externalId: 'cll_1',
            applicationId: 'application-1',
          },
        },
        id: true,
      },
    });
  });

  it('should update the call when Allo delivers it again', async () => {
    storedCall.state = 'LIVE';

    await expect(
      new AlloCallSyncService().syncCallOrThrow(CALL),
    ).resolves.toEqual({ outcome: 'UPDATED' });
    expect(mocks.mutation).toHaveBeenCalledExactlyOnceWith(expectedUpdate);
  });

  it('should leave a call in the trash alone', async () => {
    storedCall.state = 'TRASHED';

    await expect(
      new AlloCallSyncService().syncCallOrThrow(CALL),
    ).resolves.toEqual({ outcome: 'SKIPPED_DELETED' });
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('should update the call another delivery created at the same moment', async () => {
    mocks.mutation.mockImplementationOnce(async () => {
      storedCall.state = 'LIVE';
      throw new Error('duplicate key');
    });

    await expect(
      new AlloCallSyncService().syncCallOrThrow(CALL),
    ).resolves.toEqual({ outcome: 'UPDATED' });
    expect(mocks.mutation).toHaveBeenLastCalledWith(expectedUpdate);
  });

  it('should rethrow when the create failed for another reason', async () => {
    mocks.mutation.mockRejectedValueOnce(new Error('server down'));

    await expect(
      new AlloCallSyncService().syncCallOrThrow(CALL),
    ).rejects.toThrow('server down');
  });

  it('should refuse to run without the application id', () => {
    vi.stubEnv('APPLICATION_ID', '');

    expect(() => new AlloCallSyncService()).toThrow('APPLICATION_ID');
  });
});
