import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type CallParticipantRecord } from 'src/logic-functions/types/call-participant-record.type';
import { createMissingRecordsOrThrow } from 'src/logic-functions/utils/create-missing-records-or-throw.util';

export const syncCallParticipantsOrThrow = async ({
  coreApiClient,
  callParticipants,
}: {
  coreApiClient: Pick<CoreApiClient, 'query' | 'mutation'>;
  callParticipants: CallParticipantRecord[];
}): Promise<number> =>
  createMissingRecordsOrThrow({
    records: callParticipants,
    findIds: async (filter) => {
      const { callParticipants: found } = await coreApiClient.query({
        callParticipants: {
          __args: { filter, first: callParticipants.length },
          edges: { node: { id: true } },
        },
      });

      return (found?.edges ?? []).map(
        (edge: { node: { id: string } }) => edge.node.id,
      );
    },
    createRecords: async (records) => {
      await coreApiClient.mutation({
        createCallParticipants: { __args: { data: records }, id: true },
      });
    },
  });
