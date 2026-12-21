import { isNonEmptyArray, isString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';

type AlloIdTarget = 'person' | 'company';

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
        first: alloIds.length,
      },
      edges: { node: { id: true, [fieldName]: true } },
    },
  });

  if (!isDefined(records)) {
    throw new AlloSyncError({
      message: `${collection} query returned no connection`,
    });
  }

  return new Set(
    records.edges
      .map(({ node }: { node: Record<string, unknown> }) => node[fieldName])
      .filter(isString),
  );
};
