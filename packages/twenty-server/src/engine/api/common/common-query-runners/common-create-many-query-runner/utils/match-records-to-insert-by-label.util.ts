import { isNonEmptyString } from '@sniptt/guards';
import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type ConflictingFieldGroup } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/conflicting-field-group.type';
import { type PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';
import { getRecordLabelToMatch } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/get-record-label-to-match.util';
import { normalizeRecordLabel } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/normalize-record-label.util';

export const matchRecordsToInsertByLabel = ({
  recordsToInsert,
  labelFieldName,
  conflictingFieldGroups,
  existingRecordsWithSameLabel,
}: {
  recordsToInsert: Partial<ObjectRecord>[];
  labelFieldName: string;
  conflictingFieldGroups: ConflictingFieldGroup[];
  existingRecordsWithSameLabel: PartialObjectRecordWithId[];
}): {
  recordsToInsert: Partial<ObjectRecord>[];
  recordsMatchedByLabel: PartialObjectRecordWithId[];
  ambiguousLabels: string[];
  repeatedLabels: string[];
} => {
  const existingRecordsByLabel = new Map<string, PartialObjectRecordWithId[]>();

  for (const existingRecord of existingRecordsWithSameLabel) {
    const existingLabel = existingRecord[labelFieldName];

    if (
      !isNonEmptyString(existingLabel) ||
      isDefined(existingRecord.deletedAt)
    ) {
      continue;
    }

    const normalizedLabel = normalizeRecordLabel(existingLabel);

    existingRecordsByLabel.set(normalizedLabel, [
      ...(existingRecordsByLabel.get(normalizedLabel) ?? []),
      existingRecord,
    ]);
  }

  const seenLabels = new Set<string>();
  const remainingRecordsToInsert: Partial<ObjectRecord>[] = [];
  const recordsMatchedByLabel: PartialObjectRecordWithId[] = [];
  const ambiguousLabels: string[] = [];
  const repeatedLabels: string[] = [];

  for (const record of recordsToInsert) {
    const labelToMatch = getRecordLabelToMatch({
      record,
      labelFieldName,
      conflictingFieldGroups,
    });

    if (!isDefined(labelToMatch)) {
      remainingRecordsToInsert.push(record);
      continue;
    }

    if (seenLabels.has(labelToMatch)) {
      repeatedLabels.push(String(record[labelFieldName]).trim());
      continue;
    }

    seenLabels.add(labelToMatch);

    const existingRecords = existingRecordsByLabel.get(labelToMatch) ?? [];

    if (existingRecords.length === 0) {
      remainingRecordsToInsert.push(record);
      continue;
    }

    if (existingRecords.length > 1) {
      ambiguousLabels.push(String(record[labelFieldName]).trim());
      continue;
    }

    const [existingRecord] = existingRecords;

    recordsMatchedByLabel.push({
      ...record,
      [labelFieldName]: existingRecord[labelFieldName],
      id: existingRecord.id,
    });
  }

  return {
    recordsToInsert: remainingRecordsToInsert,
    recordsMatchedByLabel,
    ambiguousLabels,
    repeatedLabels,
  };
};
