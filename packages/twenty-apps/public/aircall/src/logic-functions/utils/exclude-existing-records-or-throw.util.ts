import { isDefined } from 'twenty-sdk/utils';

import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';

export type ExistingRecords = { edges: { node: { id: string } }[] };

export const excludeExistingRecordsOrThrow = <TRecord extends { id: string }>({
  records,
  existingRecords,
}: {
  records: TRecord[];
  existingRecords: ExistingRecords | null | undefined;
}): TRecord[] => {
  if (!isDefined(existingRecords)) {
    throw new AircallCallSyncError({
      message: 'Existing records query returned no connection',
    });
  }

  const existingIds = new Set(existingRecords.edges.map(({ node }) => node.id));

  return records.filter(({ id }) => !existingIds.has(id));
};
