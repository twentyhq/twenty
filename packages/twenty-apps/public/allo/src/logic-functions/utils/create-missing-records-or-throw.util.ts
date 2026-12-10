import { isNonEmptyArray } from '@sniptt/guards';

type RecordWithId = { id: string };

type IdFilter = {
  id: { in: string[] };
  deletedAt?: { is: 'NOT_NULL' };
};

// Records the user deleted count as existing, so a late webhook never brings them back
const findExistingOrDeletedIds = async ({
  ids,
  findIds,
}: {
  ids: string[];
  findIds: (filter: IdFilter) => Promise<string[]>;
}): Promise<Set<string>> => {
  const [activeIds, deletedIds] = await Promise.all([
    findIds({ id: { in: ids } }),
    findIds({ id: { in: ids }, deletedAt: { is: 'NOT_NULL' } }),
  ]);

  return new Set([...activeIds, ...deletedIds]);
};

export const createMissingRecordsOrThrow = async <
  TRecord extends RecordWithId,
>({
  records,
  findIds,
  createRecords,
}: {
  records: TRecord[];
  findIds: (filter: IdFilter) => Promise<string[]>;
  createRecords: (records: TRecord[]) => Promise<void>;
}): Promise<number> => {
  if (!isNonEmptyArray(records)) {
    return 0;
  }

  const ids = records.map((record) => record.id);
  const existingIds = await findExistingOrDeletedIds({ ids, findIds });
  const missingRecords = records.filter(
    (record) => !existingIds.has(record.id),
  );

  if (!isNonEmptyArray(missingRecords)) {
    return 0;
  }

  try {
    await createRecords(missingRecords);
  } catch (error) {
    const idsAfterFailure = await findExistingOrDeletedIds({ ids, findIds });
    const wereCreatedConcurrently = missingRecords.every((record) =>
      idsAfterFailure.has(record.id),
    );

    if (!wereCreatedConcurrently) {
      throw error;
    }

    return 0;
  }

  return missingRecords.length;
};
