import { isNonEmptyArray, isString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';

type AlloIdTarget = 'person' | 'company';

// Twenty's page limit: one id may sit on several records, so a short page could hide a taken id
const QUERY_MAX_RECORDS = 200;

const ALLO_ID_FIELD_BY_TARGET: Record<
  AlloIdTarget,
  { collection: string; fieldName: string }
> = {
  person: { collection: 'people', fieldName: 'alloContactId' },
  company: { collection: 'companies', fieldName: 'alloCompanyId' },
};

// Trashed records keep their Allo id, so restoring one doesn't leave two records on it
export const findAlloIdsSavedOnOtherRecordsOrThrow = async ({
  target,
  recordIds,
  alloIds,
}: {
  target: AlloIdTarget;
  recordIds: string[];
  alloIds: string[];
}): Promise<Set<string>> => {
  if (!isNonEmptyArray(alloIds)) {
    return new Set();
  }

  const { collection, fieldName } = ALLO_ID_FIELD_BY_TARGET[target];
  const { [collection]: records } = await new CoreApiClient().query({
    [collection]: {
      __args: {
        filter: {
          [fieldName]: { in: alloIds },
          not: { id: { in: recordIds } },
          or: [
            { deletedAt: { is: 'NULL' } },
            { deletedAt: { is: 'NOT_NULL' } },
          ],
        },
        first: QUERY_MAX_RECORDS,
      },
      edges: { node: { id: true, [fieldName]: true } },
      pageInfo: { hasNextPage: true },
    },
  });

  if (!isDefined(records)) {
    throw new AlloSyncError({
      message: `${collection} query returned no connection`,
    });
  }

  if (records.pageInfo.hasNextPage) {
    throw new AlloSyncError({
      message: `More than ${QUERY_MAX_RECORDS} ${collection} share these Allo ids`,
    });
  }

  return new Set(
    records.edges
      .map(
        ({ node }: { node: Record<string, string | null> }) => node[fieldName],
      )
      .filter(isString),
  );
};
