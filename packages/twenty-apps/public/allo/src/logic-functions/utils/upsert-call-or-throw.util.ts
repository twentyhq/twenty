import { isNonEmptyArray } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { type CallSyncFields } from 'src/logic-functions/types/call-sync-fields.type';
import { type CallUpsertOutcome } from 'src/logic-functions/types/call-upsert-outcome.type';

const doesCallMatchOrThrow = async ({
  coreApiClient,
  filter,
}: {
  coreApiClient: Pick<CoreApiClient, 'query'>;
  filter: {
    id: { eq: string };
    deletedAt?: { is: 'NOT_NULL' };
  };
}): Promise<boolean> => {
  const { calls } = await coreApiClient.query({
    calls: {
      __args: { filter, first: 1 },
      edges: { node: { id: true } },
    },
  });

  if (!isDefined(calls)) {
    throw new Error('Calls query returned no connection');
  }

  return isNonEmptyArray(calls.edges);
};

const updateCallOrThrow = async ({
  coreApiClient,
  callId,
  fields,
}: {
  coreApiClient: Pick<CoreApiClient, 'mutation'>;
  callId: string;
  fields: CallSyncFields;
}): Promise<void> => {
  await coreApiClient.mutation({
    updateCall: {
      __args: { id: callId, data: fields },
      id: true,
    },
  });
};

export const upsertCallOrThrow = async ({
  coreApiClient,
  callId,
  fields,
}: {
  coreApiClient: Pick<CoreApiClient, 'query' | 'mutation'>;
  callId: string;
  fields: CallSyncFields;
}): Promise<CallUpsertOutcome> => {
  if (
    await doesCallMatchOrThrow({
      coreApiClient,
      filter: { id: { eq: callId }, deletedAt: { is: 'NOT_NULL' } },
    })
  ) {
    return 'SKIPPED_DELETED';
  }

  if (
    await doesCallMatchOrThrow({
      coreApiClient,
      filter: { id: { eq: callId } },
    })
  ) {
    await updateCallOrThrow({ coreApiClient, callId, fields });

    return 'UPDATED';
  }

  try {
    await coreApiClient.mutation({
      createCall: {
        __args: { data: { id: callId, ...fields } },
        id: true,
      },
    });

    return 'CREATED';
  } catch (error) {
    const wasCreatedConcurrently = await doesCallMatchOrThrow({
      coreApiClient,
      filter: { id: { eq: callId } },
    });

    if (!wasCreatedConcurrently) {
      throw error;
    }

    await updateCallOrThrow({ coreApiClient, callId, fields });

    return 'UPDATED';
  }
};
