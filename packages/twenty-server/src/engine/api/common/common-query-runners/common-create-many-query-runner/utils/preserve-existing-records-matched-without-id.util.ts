import { isDefined } from 'twenty-shared/utils';

import { type ExistingRecordPreservedOnUpsert } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/existing-record-preserved-on-upsert.type';
import { type PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';
import { wouldRecordInputChangeExistingRecord } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/would-record-input-change-existing-record.util';

export const preserveExistingRecordsMatchedWithoutId = ({
  matchedRecords,
  existingRecords,
  existingRecordIdsMatchedWithoutId,
}: {
  matchedRecords: PartialObjectRecordWithId[];
  existingRecords: PartialObjectRecordWithId[];
  existingRecordIdsMatchedWithoutId: string[];
}): {
  recordsToUpdate: PartialObjectRecordWithId[];
  preservedExistingRecords: ExistingRecordPreservedOnUpsert[];
} => {
  const preservedRecordIds = new Set(existingRecordIdsMatchedWithoutId);
  const existingRecordById = new Map(
    existingRecords.map((existingRecord) => [
      existingRecord.id,
      existingRecord,
    ]),
  );

  const preservedExistingRecords = matchedRecords.flatMap((matchedRecord) => {
    const existingRecord = existingRecordById.get(matchedRecord.id);

    if (
      !preservedRecordIds.has(matchedRecord.id) ||
      !isDefined(existingRecord)
    ) {
      return [];
    }

    return [
      {
        existingRecord,
        wouldHaveChanged: wouldRecordInputChangeExistingRecord({
          recordInput: matchedRecord,
          existingRecord,
        }),
      },
    ];
  });

  return {
    recordsToUpdate: matchedRecords.filter(
      ({ id }) => !preservedRecordIds.has(id),
    ),
    preservedExistingRecords,
  };
};
