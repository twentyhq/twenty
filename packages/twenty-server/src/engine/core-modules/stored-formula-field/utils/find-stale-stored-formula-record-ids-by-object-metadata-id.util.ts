import { isNonEmptyString } from '@sniptt/guards';

import { type StoredFormulaSourceRecordChange } from 'src/engine/core-modules/stored-formula-field/types/stored-formula-source-record-change.type';
import { type StoredFormulaRecordWatchPlan } from 'src/engine/core-modules/stored-formula-field/types/stored-formula-watch-plans.type';

export const findStaleStoredFormulaRecordIdsByObjectMetadataId = ({
  recordChanges,
  watchPlans,
  isRecordUpdate,
}: {
  recordChanges: Pick<StoredFormulaSourceRecordChange, 'properties'>[];
  watchPlans: StoredFormulaRecordWatchPlan[];
  isRecordUpdate: boolean;
}): Record<string, string[]> => {
  const staleRecordIdsByObjectMetadataId: Record<string, Set<string>> = {};

  for (const {
    objectMetadataId,
    joinColumnName,
    watchedFieldNames,
  } of watchPlans) {
    for (const { properties } of recordChanges) {
      const { before, after, updatedFields } = properties;

      if (
        isRecordUpdate &&
        !(updatedFields ?? []).some((fieldName) =>
          watchedFieldNames.has(fieldName),
        )
      ) {
        continue;
      }

      for (const recordId of [
        before?.[joinColumnName],
        after?.[joinColumnName],
      ]) {
        if (!isNonEmptyString(recordId)) {
          continue;
        }

        staleRecordIdsByObjectMetadataId[objectMetadataId] ??= new Set();
        staleRecordIdsByObjectMetadataId[objectMetadataId].add(recordId);
      }
    }
  }

  return Object.fromEntries(
    Object.entries(staleRecordIdsByObjectMetadataId).map(
      ([objectMetadataId, recordIds]) => [objectMetadataId, [...recordIds]],
    ),
  );
};
