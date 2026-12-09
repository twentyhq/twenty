import { describe, expect, it, vi } from 'vitest';

import { type CallSyncFields } from 'src/logic-functions/types/call-sync-fields.type';
import { upsertCallOrThrow } from 'src/logic-functions/utils/upsert-call-or-throw.util';

const CALL_ID = '4fb1c0a5-3b62-4c0f-9d0b-5f0f6b1f2a11';

const FIELDS: CallSyncFields = {
  title: 'Call with +33 6 12 34 56 78',
  direction: 'INBOUND',
  status: 'ANSWERED',
  startedAt: '2026-12-09T09:00:00.000Z',
  answeredAt: null,
  endedAt: '2026-12-09T09:05:00.000Z',
  externalId: 'allo-call-1',
  applicationId: 'application-1',
};

const buildCoreApiClient = ({
  isDeleted,
  isExisting,
}: {
  isDeleted: boolean;
  isExisting: boolean;
}) => ({
  query: vi
    .fn()
    .mockResolvedValueOnce({
      calls: { edges: isDeleted ? [{ node: { id: CALL_ID } }] : [] },
    })
    .mockResolvedValueOnce({
      calls: { edges: isExisting ? [{ node: { id: CALL_ID } }] : [] },
    }),
  mutation: vi.fn().mockResolvedValue({}),
});

const upsert = (coreApiClient: ReturnType<typeof buildCoreApiClient>) =>
  upsertCallOrThrow({ coreApiClient, callId: CALL_ID, fields: FIELDS });

describe('upsertCallOrThrow', () => {
  it('should create the call when it does not exist', async () => {
    const coreApiClient = buildCoreApiClient({
      isDeleted: false,
      isExisting: false,
    });

    await expect(upsert(coreApiClient)).resolves.toBe('CREATED');
    expect(coreApiClient.mutation).toHaveBeenCalledExactlyOnceWith({
      createCall: {
        __args: { data: { id: CALL_ID, ...FIELDS } },
        id: true,
      },
    });
  });

  it('should update the call when it exists', async () => {
    const coreApiClient = buildCoreApiClient({
      isDeleted: false,
      isExisting: true,
    });

    await expect(upsert(coreApiClient)).resolves.toBe('UPDATED');
    expect(coreApiClient.mutation).toHaveBeenCalledExactlyOnceWith({
      updateCall: { __args: { id: CALL_ID, data: FIELDS }, id: true },
    });
  });

  it('should leave a call the user deleted alone', async () => {
    const coreApiClient = buildCoreApiClient({
      isDeleted: true,
      isExisting: false,
    });

    await expect(upsert(coreApiClient)).resolves.toBe('SKIPPED_DELETED');
    expect(coreApiClient.mutation).not.toHaveBeenCalled();
  });

  it('should update the call another webhook created at the same moment', async () => {
    const coreApiClient = buildCoreApiClient({
      isDeleted: false,
      isExisting: false,
    });

    coreApiClient.query.mockResolvedValueOnce({
      calls: { edges: [{ node: { id: CALL_ID } }] },
    });
    coreApiClient.mutation
      .mockRejectedValueOnce(new Error('duplicate key'))
      .mockResolvedValueOnce({});

    await expect(upsert(coreApiClient)).resolves.toBe('UPDATED');
    expect(coreApiClient.mutation).toHaveBeenLastCalledWith({
      updateCall: { __args: { id: CALL_ID, data: FIELDS }, id: true },
    });
  });

  it('should rethrow when the create failed for another reason', async () => {
    const coreApiClient = buildCoreApiClient({
      isDeleted: false,
      isExisting: false,
    });

    coreApiClient.query.mockResolvedValueOnce({ calls: { edges: [] } });
    coreApiClient.mutation.mockRejectedValueOnce(new Error('server down'));

    await expect(upsert(coreApiClient)).rejects.toThrow('server down');
  });
});
