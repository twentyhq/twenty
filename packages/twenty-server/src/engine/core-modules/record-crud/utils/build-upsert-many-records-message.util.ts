import { isDefined } from 'twenty-shared/utils';

export const buildUpsertManyRecordsMessage = ({
  upsertedRecordsMessage,
  unchangedCount,
  skippedExistingCount,
  ambiguousLabels,
  repeatedLabelsCount,
}: {
  upsertedRecordsMessage: string;
  unchangedCount: number;
  skippedExistingCount: number;
  ambiguousLabels: string[];
  repeatedLabelsCount: number;
}): string =>
  [
    upsertedRecordsMessage,
    unchangedCount > 0
      ? `${unchangedCount} rows already matched existing records exactly`
      : undefined,
    skippedExistingCount > 0
      ? `${skippedExistingCount} rows were NOT written because they would change values of existing records; ask the user before sending them again with updateExisting: true`
      : undefined,
    ambiguousLabels.length > 0
      ? `${ambiguousLabels.length} rows were NOT written because several existing records share their name (${ambiguousLabels.join(', ')}); ask the user which one is meant`
      : undefined,
    repeatedLabelsCount > 0
      ? `${repeatedLabelsCount} rows repeated the name of an earlier row and were not written again`
      : undefined,
  ]
    .filter(isDefined)
    .join('. ');
