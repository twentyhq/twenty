import { isDefined } from 'twenty-shared/utils';

import { type splitRecordsToUpsert } from 'src/engine/core-modules/record-crud/utils/split-records-to-upsert.util';

export const buildUpsertSplitMessages = (
  split: ReturnType<typeof splitRecordsToUpsert> | undefined,
): string[] => {
  if (!isDefined(split)) {
    return [];
  }

  const {
    unchangedExistingRecords,
    skippedExistingRecords,
    ambiguousLabels,
    repeatedLabels,
  } = split;

  return [
    ...(unchangedExistingRecords.length > 0
      ? [
          `${unchangedExistingRecords.length} rows already matched existing records exactly`,
        ]
      : []),
    ...(skippedExistingRecords.length > 0
      ? [
          `${skippedExistingRecords.length} rows were NOT written because they would change values of existing records; ask the user before sending them again with updateExisting: true`,
        ]
      : []),
    ...(ambiguousLabels.length > 0
      ? [
          `${ambiguousLabels.length} rows were NOT written because several existing records share their name (${ambiguousLabels.join(', ')}); ask the user which one is meant`,
        ]
      : []),
    ...(repeatedLabels.length > 0
      ? [
          `${repeatedLabels.length} rows repeated the name of an earlier row and were not written again`,
        ]
      : []),
  ];
};
