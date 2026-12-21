import { isNonEmptyString } from '@sniptt/guards';
import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type ConflictingFieldGroup } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/conflicting-field-group.type';
import { type PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';
import { getMatchingRecordId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/get-matching-record-id.util';
import { getRecordLabelToMatch } from 'src/engine/core-modules/record-crud/utils/get-record-label-to-match.util';
import { normalizeRecordLabel } from 'src/engine/core-modules/record-crud/utils/normalize-record-label.util';
import { wouldRecordInputChangeExistingRecord } from 'src/engine/core-modules/record-crud/utils/would-record-input-change-existing-record.util';

type SplitRecordsToUpsert = {
  recordsToWrite: Partial<ObjectRecord>[];
  unchangedExistingRecords: PartialObjectRecordWithId[];
  skippedExistingRecords: PartialObjectRecordWithId[];
  ambiguousLabels: string[];
  repeatedLabels: string[];
};

const groupLiveRecordsByLabel = ({
  existingRecords,
  labelFieldName,
}: {
  existingRecords: PartialObjectRecordWithId[];
  labelFieldName: string;
}): Map<string, PartialObjectRecordWithId[]> => {
  const liveRecordsByLabel = new Map<string, PartialObjectRecordWithId[]>();

  for (const existingRecord of existingRecords) {
    const existingLabel = existingRecord[labelFieldName];

    if (
      !isNonEmptyString(existingLabel) ||
      isDefined(existingRecord.deletedAt)
    ) {
      continue;
    }

    const normalizedLabel = normalizeRecordLabel(existingLabel);

    liveRecordsByLabel.set(normalizedLabel, [
      ...(liveRecordsByLabel.get(normalizedLabel) ?? []),
      existingRecord,
    ]);
  }

  return liveRecordsByLabel;
};

export const splitRecordsToUpsert = ({
  records,
  processedRecords,
  conflictingFieldGroups,
  shouldPreserveExistingRecords,
  shouldUpdateRecordsMatchedByLabel,
  existingRecordsMatchedByUniqueField,
  labelFieldName,
  existingRecordsWithSameLabel,
}: {
  records: Partial<ObjectRecord>[];
  processedRecords: Partial<ObjectRecord>[];
  conflictingFieldGroups: ConflictingFieldGroup[];
  shouldPreserveExistingRecords: boolean;
  shouldUpdateRecordsMatchedByLabel: boolean;
  existingRecordsMatchedByUniqueField: PartialObjectRecordWithId[];
  labelFieldName: string | undefined;
  existingRecordsWithSameLabel: PartialObjectRecordWithId[];
}): SplitRecordsToUpsert => {
  const split: SplitRecordsToUpsert = {
    recordsToWrite: [],
    unchangedExistingRecords: [],
    skippedExistingRecords: [],
    ambiguousLabels: [],
    repeatedLabels: [],
  };

  const existingRecordById = new Map(
    existingRecordsMatchedByUniqueField.map((existingRecord) => [
      existingRecord.id,
      existingRecord,
    ]),
  );
  const liveRecordsByLabel = isDefined(labelFieldName)
    ? groupLiveRecordsByLabel({
        existingRecords: existingRecordsWithSameLabel,
        labelFieldName,
      })
    : new Map<string, PartialObjectRecordWithId[]>();
  const seenLabels = new Set<string>();

  const preserveExistingRecord = ({
    recordInput,
    existingRecord,
  }: {
    recordInput: Partial<ObjectRecord>;
    existingRecord: PartialObjectRecordWithId;
  }) => {
    const wouldChange = wouldRecordInputChangeExistingRecord({
      recordInput,
      existingRecord,
    });

    (wouldChange
      ? split.skippedExistingRecords
      : split.unchangedExistingRecords
    ).push(existingRecord);
  };

  records.forEach((record, index) => {
    const processedRecord = processedRecords[index];

    const existingRecordIdMatchedByUniqueField = shouldPreserveExistingRecords
      ? getMatchingRecordId(
          processedRecord,
          conflictingFieldGroups,
          existingRecordsMatchedByUniqueField,
        )
      : undefined;
    const existingRecordMatchedByUniqueField = isDefined(
      existingRecordIdMatchedByUniqueField,
    )
      ? existingRecordById.get(existingRecordIdMatchedByUniqueField)
      : undefined;

    if (
      isDefined(existingRecordMatchedByUniqueField) &&
      processedRecord.id !== existingRecordMatchedByUniqueField.id
    ) {
      preserveExistingRecord({
        recordInput: processedRecord,
        existingRecord: existingRecordMatchedByUniqueField,
      });

      return;
    }

    const labelToMatch = isDefined(labelFieldName)
      ? getRecordLabelToMatch({
          record: processedRecord,
          labelFieldName,
          conflictingFieldGroups,
        })
      : undefined;

    if (!isDefined(labelFieldName) || !isDefined(labelToMatch)) {
      split.recordsToWrite.push(record);

      return;
    }

    const writtenLabel = String(processedRecord[labelFieldName]).trim();

    if (seenLabels.has(labelToMatch)) {
      split.repeatedLabels.push(writtenLabel);

      return;
    }

    seenLabels.add(labelToMatch);

    const liveRecordsWithSameLabel = liveRecordsByLabel.get(labelToMatch) ?? [];

    if (liveRecordsWithSameLabel.length === 0) {
      split.recordsToWrite.push(record);

      return;
    }

    if (liveRecordsWithSameLabel.length > 1) {
      split.ambiguousLabels.push(writtenLabel);

      return;
    }

    const [existingRecord] = liveRecordsWithSameLabel;
    const existingSpelling = {
      [labelFieldName]: existingRecord[labelFieldName],
    };

    if (!shouldUpdateRecordsMatchedByLabel) {
      preserveExistingRecord({
        recordInput: { ...processedRecord, ...existingSpelling },
        existingRecord,
      });

      return;
    }

    split.recordsToWrite.push({
      ...record,
      ...existingSpelling,
      id: existingRecord.id,
    });
  });

  return split;
};
