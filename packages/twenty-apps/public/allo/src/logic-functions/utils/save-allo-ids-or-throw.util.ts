import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';

type AlloIdTarget = 'person' | 'company';

const ALLO_ID_TARGETS: Record<
  AlloIdTarget,
  { collection: string; upsertMutation: string; fieldName: string }
> = {
  person: {
    collection: 'people',
    upsertMutation: 'createPeople',
    fieldName: 'alloContactId',
  },
  company: {
    collection: 'companies',
    upsertMutation: 'createCompanies',
    fieldName: 'alloCompanyId',
  },
};

// One upsert instead of one update per record. Upsert creates a destroyed record and restores
// a trashed one, so it only gets the records still live right before it.
export const saveAlloIdsOrThrow = async ({
  target,
  alloIdByRecordId,
}: {
  target: AlloIdTarget;
  alloIdByRecordId: Map<string, string>;
}): Promise<void> => {
  const { collection, upsertMutation, fieldName } = ALLO_ID_TARGETS[target];
  const recordIds = [...alloIdByRecordId.keys()];

  if (!isNonEmptyArray(recordIds)) {
    return;
  }

  const client = new CoreApiClient();
  const { [collection]: liveRecords } = await client.query({
    [collection]: {
      __args: { filter: { id: { in: recordIds } }, first: recordIds.length },
      edges: { node: { id: true } },
    },
  });

  if (!isDefined(liveRecords)) {
    throw new AlloSyncError({
      message: `${collection} query returned no connection`,
    });
  }

  const records = liveRecords.edges.map(
    ({ node: { id } }: { node: { id: string } }) => ({
      id,
      [fieldName]: alloIdByRecordId.get(id),
    }),
  );

  if (isNonEmptyArray(records)) {
    await client.mutation({
      [upsertMutation]: { __args: { data: records, upsert: true }, id: true },
    });
  }
};
