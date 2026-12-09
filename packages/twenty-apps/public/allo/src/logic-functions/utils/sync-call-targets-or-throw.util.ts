import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { computeAlloCallTargetId } from 'src/logic-functions/utils/compute-allo-record-id.util';
import { createMissingRecordsOrThrow } from 'src/logic-functions/utils/create-missing-records-or-throw.util';

const findTargetedPersonIds = async ({
  coreApiClient,
  callId,
}: {
  coreApiClient: Pick<CoreApiClient, 'query'>;
  callId: string;
}): Promise<Set<string>> => {
  const { callTargets } = await coreApiClient.query({
    callTargets: {
      __args: { filter: { callId: { eq: callId } }, first: 100 },
      edges: { node: { targetPersonId: true } },
    },
  });

  return new Set(
    (callTargets?.edges ?? [])
      .map(
        (edge: { node: { targetPersonId?: string | null } }) =>
          edge.node.targetPersonId,
      )
      .filter(isDefined),
  );
};

// Files the call on each matched person, skipping people a user already filed it on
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
  if (personIds.length === 0) {
    return 0;
  }

  const targetedPersonIds = await findTargetedPersonIds({
    coreApiClient,
    callId,
  });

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
      const { callTargets: found } = await coreApiClient.query({
        callTargets: {
          __args: { filter, first: callTargets.length },
          edges: { node: { id: true } },
        },
      });

      return (found?.edges ?? []).map(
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
