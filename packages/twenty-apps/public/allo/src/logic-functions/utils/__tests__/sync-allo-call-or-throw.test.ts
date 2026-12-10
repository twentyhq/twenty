import { isDefined } from 'twenty-sdk/utils';
import { describe, expect, it, vi } from 'vitest';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { computeAlloCallId } from 'src/logic-functions/utils/compute-allo-call-id.util';
import { syncAlloCallOrThrow } from 'src/logic-functions/utils/sync-allo-call-or-throw.util';

type QueryRequest = Partial<
  Record<string, { __args: { filter: Record<string, unknown> } }>
>;

const OUTBOUND_CALL: AlloCallCompletedEvent = {
  id: 'cll_1',
  startDate: '2026-12-09T09:00:00.000Z',
  type: 'OUTBOUND',
  result: 'ANSWERED',
  fromNumber: '+33112345678',
  fromName: 'Acme',
  toNumber: '+33 6 12 34 56 78',
  toName: 'Marie Dupont',
  lengthInMinutes: 2,
};

const CALL_ID = computeAlloCallId('cll_1');

const buildCoreApiClient = ({
  isCallDeleted = false,
}: { isCallDeleted?: boolean } = {}) => ({
  query: vi.fn().mockImplementation(async (request: QueryRequest) => {
    if (isDefined(request.calls)) {
      const isDeletedLookup = isDefined(request.calls.__args.filter.deletedAt);

      return {
        calls: {
          edges:
            isDeletedLookup && isCallDeleted ? [{ node: { id: CALL_ID } }] : [],
        },
      };
    }

    return Object.fromEntries(
      Object.keys(request).map((key) => [key, { edges: [] }]),
    );
  }),
  mutation: vi.fn().mockResolvedValue({}),
});

describe('syncAlloCallOrThrow', () => {
  it('should write the call', async () => {
    const coreApiClient = buildCoreApiClient();

    await expect(
      syncAlloCallOrThrow({
        coreApiClient,
        call: OUTBOUND_CALL,
        applicationId: 'application-1',
      }),
    ).resolves.toEqual({
      outcome: 'CREATED',
    });

    expect(coreApiClient.mutation).toHaveBeenCalledTimes(1);
    expect(coreApiClient.mutation).toHaveBeenNthCalledWith(1, {
      createCall: {
        __args: {
          data: expect.objectContaining({
            id: CALL_ID,
            direction: 'OUTBOUND',
            externalId: 'cll_1',
            applicationId: 'application-1',
          }),
        },
        id: true,
      },
    });
  });

  it('should write nothing for a call the user deleted', async () => {
    const coreApiClient = buildCoreApiClient({ isCallDeleted: true });

    await expect(
      syncAlloCallOrThrow({
        coreApiClient,
        call: OUTBOUND_CALL,
        applicationId: 'application-1',
      }),
    ).resolves.toEqual({
      outcome: 'SKIPPED_DELETED',
    });
    expect(coreApiClient.mutation).not.toHaveBeenCalled();
  });
});
