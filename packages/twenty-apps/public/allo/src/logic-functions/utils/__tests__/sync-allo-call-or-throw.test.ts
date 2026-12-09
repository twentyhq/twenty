import { isDefined } from 'twenty-sdk/utils';
import { describe, expect, it, vi } from 'vitest';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { computeAlloCallId } from 'src/logic-functions/utils/compute-allo-call-id.util';
import { computeAlloCallParticipantId } from 'src/logic-functions/utils/compute-allo-call-participant-id.util';
import { computeAlloCallTargetId } from 'src/logic-functions/utils/compute-allo-call-target-id.util';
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
  userEmail: 'john@acme.com',
};

const CALL_ID = computeAlloCallId('cll_1');

const JANE = {
  id: 'person-jane',
  phones: {
    primaryPhoneCallingCode: '+33',
    primaryPhoneNumber: '612345678',
    additionalPhones: [],
  },
};

const buildCoreApiClient = ({
  isCallDeleted = false,
  deletedTargetPersonIds = [],
}: { isCallDeleted?: boolean; deletedTargetPersonIds?: string[] } = {}) => ({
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

    if (isDefined(request.people)) {
      return {
        people: {
          edges: [{ node: JANE }],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      };
    }

    if (
      isDefined(request.callTargets) &&
      isDefined(request.callTargets.__args.filter.deletedAt)
    ) {
      return {
        callTargets: {
          edges: deletedTargetPersonIds.map((targetPersonId) => ({
            node: { id: 'manual-target', targetPersonId },
          })),
        },
      };
    }

    if (isDefined(request.workspaceMembers)) {
      return {
        workspaceMembers: { edges: [{ node: { id: 'member-john' } }] },
      };
    }

    return Object.fromEntries(
      Object.keys(request).map((key) => [key, { edges: [] }]),
    );
  }),
  mutation: vi.fn().mockResolvedValue({}),
});

describe('syncAlloCallOrThrow', () => {
  it('should write the call, both sides and file it on the matched person', async () => {
    const coreApiClient = buildCoreApiClient();

    await expect(
      syncAlloCallOrThrow({
        coreApiClient,
        call: OUTBOUND_CALL,
        applicationId: 'application-1',
      }),
    ).resolves.toEqual({
      outcome: 'CREATED',
      createdParticipantCount: 2,
      createdTargetCount: 1,
    });

    expect(coreApiClient.mutation).toHaveBeenCalledTimes(3);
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
    expect(coreApiClient.mutation).toHaveBeenNthCalledWith(2, {
      createCallParticipants: {
        __args: {
          data: [
            {
              id: computeAlloCallParticipantId({
                alloCallId: 'cll_1',
                role: 'FROM',
              }),
              callId: CALL_ID,
              role: 'FROM',
              handle: '+33112345678',
              displayName: 'Acme',
              personId: null,
              workspaceMemberId: 'member-john',
            },
            {
              id: computeAlloCallParticipantId({
                alloCallId: 'cll_1',
                role: 'TO',
              }),
              callId: CALL_ID,
              role: 'TO',
              handle: '+33612345678',
              displayName: 'Marie Dupont',
              personId: 'person-jane',
              workspaceMemberId: null,
            },
          ],
        },
        id: true,
      },
    });
    expect(coreApiClient.mutation).toHaveBeenNthCalledWith(3, {
      createCallTargets: {
        __args: {
          data: [
            {
              id: computeAlloCallTargetId({
                alloCallId: 'cll_1',
                personId: 'person-jane',
              }),
              callId: CALL_ID,
              targetPersonId: 'person-jane',
              isAutomaticallyAssigned: true,
              isManuallyAssigned: false,
            },
          ],
        },
        id: true,
      },
    });
  });

  it('should not file the call again on a person the user unlinked', async () => {
    const coreApiClient = buildCoreApiClient({
      deletedTargetPersonIds: ['person-jane'],
    });

    await expect(
      syncAlloCallOrThrow({
        coreApiClient,
        call: OUTBOUND_CALL,
        applicationId: 'application-1',
      }),
    ).resolves.toEqual({
      outcome: 'CREATED',
      createdParticipantCount: 2,
      createdTargetCount: 0,
    });
    expect(coreApiClient.mutation).toHaveBeenCalledTimes(2);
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
      createdParticipantCount: 0,
      createdTargetCount: 0,
    });
    expect(coreApiClient.mutation).not.toHaveBeenCalled();
  });
});
