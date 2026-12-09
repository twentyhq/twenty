import { isNonEmptyArray } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { computeAlloCallTargetId } from 'src/logic-functions/utils/compute-allo-call-target-id.util';
import { createMissingRecordsOrThrow } from 'src/logic-functions/utils/create-missing-records-or-throw.util';

const CALL_TARGETS_PER_CALL_MAX = 100;

const findTargetedPersonIdsOrThrow = async ({
  coreApiClient,
  filter,
}: {
  coreApiClient: Pick<CoreApiClient, 'query'>;
  filter: { callId: { eq: string }; deletedAt?: { is: 'NOT_NULL' } };
}): Promise<string[]> => {
  const { callTargets } = await coreApiClient.query({
    callTargets: {
      __args: { filter, first: CALL_TARGETS_PER_CALL_MAX },
      edges: { node: { targetPersonId: true } },
    },
  });

  if (!isDefined(callTargets)) {
    throw new Error('Call targets query returned no connection');
  }

  return callTargets.edges
    .map(
      (edge: { node: { targetPersonId?: string | null } }) =>
        edge.node.targetPersonId,
    )
    .filter(isDefined);
};

export const syncCallTargetsOrThrow = async ({
  coreApiClient,
  alloCallId,
  callId,
  personIds,
}: {
  coreApiClient: Pick<CoreApiClient, 'query' | 'mutation'>;
  alloCallId: string;
  callId: string;
  personIds: string[];
}): Promise<number> => {
  if (!isNonEmptyArray(personIds)) {
    return 0;
  }

  // Deleted targets count too, so a link the user removed is never filed again
  const [activePersonIds, deletedPersonIds] = await Promise.all([
    findTargetedPersonIdsOrThrow({
      coreApiClient,
      filter: { callId: { eq: callId } },
    }),
    findTargetedPersonIdsOrThrow({
      coreApiClient,
      filter: { callId: { eq: callId }, deletedAt: { is: 'NOT_NULL' } },
    }),
  ]);
  const targetedPersonIds = new Set([...activePersonIds, ...deletedPersonIds]);

  const callTargets = [...new Set(personIds)]
    .filter((personId) => !targetedPersonIds.has(personId))
    .map((personId) => ({
      id: computeAlloCallTargetId({ alloCallId, personId }),
      callId,
      targetPersonId: personId,
      isAutomaticallyAssigned: true,
      isManuallyAssigned: false,
    }));

  return createMissingRecordsOrThrow({
    records: callTargets,
    findIds: async (filter) => {
      const { callTargets: foundCallTargets } = await coreApiClient.query({
        callTargets: {
          __args: { filter, first: callTargets.length },
          edges: { node: { id: true } },
        },
      });

      if (!isDefined(foundCallTargets)) {
        throw new Error('Call targets query returned no connection');
      }

      return foundCallTargets.edges.map(
        (edge: { node: { id: string } }) => edge.node.id,
      );
    },
    createRecords: async (records) => {
      await coreApiClient.mutation({
        createCallTargets: { __args: { data: records }, id: true },
      });
    },
  });
};
