import { describe, expect, it, vi } from 'vitest';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import {
  computeAlloCallId,
  computeAlloCallParticipantId,
  computeAlloCallTargetId,
} from 'src/logic-functions/utils/compute-allo-record-id.util';
import { syncAlloCallOrThrow } from 'src/logic-functions/utils/sync-allo-call-or-throw.util';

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
}: { isCallDeleted?: boolean } = {}) => ({
  query: vi.fn().mockImplementation(async (request: object) => {
    const [key] = Object.keys(request);

    switch (key) {
      case 'calls': {
        const filter = (request as { calls: { __args: { filter: object } } })
          .calls.__args.filter;
        const isDeletedLookup = 'deletedAt' in filter;

        return {
          calls: {
            edges:
              isDeletedLookup && isCallDeleted
                ? [{ node: { id: CALL_ID } }]
                : [],
          },
        };
      }
      case 'people':
        return { people: { edges: [{ node: JANE }] } };
      case 'workspaceMembers':
        return {
          workspaceMembers: { edges: [{ node: { id: 'member-john' } }] },
        };
      default:
        return { [key]: { edges: [] } };
    }
  }),
  mutation: vi.fn().mockResolvedValue({}),
});

const findMutation = (
  coreApiClient: ReturnType<typeof buildCoreApiClient>,
  name: string,
) =>
  coreApiClient.mutation.mock.calls
    .map(
      ([request]) => request as Record<string, { __args: { data: unknown } }>,
    )
    .find((request) => name in request)?.[name].__args.data;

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

    expect(findMutation(coreApiClient, 'createCall')).toMatchObject({
      id: CALL_ID,
      direction: 'OUTBOUND',
      externalId: 'cll_1',
    });

    expect(findMutation(coreApiClient, 'createCallParticipants')).toEqual([
      {
        id: computeAlloCallParticipantId({ alloCallId: 'cll_1', role: 'FROM' }),
        callId: CALL_ID,
        role: 'FROM',
        handle: '+33112345678',
        displayName: 'Acme',
        personId: null,
        workspaceMemberId: 'member-john',
      },
      {
        id: computeAlloCallParticipantId({ alloCallId: 'cll_1', role: 'TO' }),
        callId: CALL_ID,
        role: 'TO',
        handle: '+33612345678',
        displayName: 'Marie Dupont',
        personId: 'person-jane',
        workspaceMemberId: null,
      },
    ]);

    expect(findMutation(coreApiClient, 'createCallTargets')).toEqual([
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
    ]);
  });

  it('should write nothing for a call the user deleted', async () => {
    const coreApiClient = buildCoreApiClient({ isCallDeleted: true });

    await expect(
      syncAlloCallOrThrow({
        coreApiClient,
        call: OUTBOUND_CALL,
        applicationId: null,
      }),
    ).resolves.toEqual({
      outcome: 'SKIPPED_DELETED',
      createdParticipantCount: 0,
      createdTargetCount: 0,
    });
    expect(coreApiClient.mutation).not.toHaveBeenCalled();
  });
});
