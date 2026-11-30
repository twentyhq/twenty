import { msg } from '@lingui/core/macro';
import { isDate } from '@sniptt/guards';
import { FieldMetadataType, type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  type ConflictingFieldGroup,
  type ConflictingFieldValue,
} from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/conflicting-field-group.type';
import { type PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';
import { getValueFromPath } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/get-value-from-path.util';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

const getTimestamp = (value: ConflictingFieldValue): number =>
  isDate(value) ? value.getTime() : Date.parse(String(value));

const areConflictingFieldValuesEqual = ({
  fieldType,
  existingValue,
  requestValue,
}: {
  fieldType: FieldMetadataType;
  existingValue: ConflictingFieldValue;
  requestValue: ConflictingFieldValue;
}): boolean => {
  if (fieldType === FieldMetadataType.DATE_TIME) {
    return getTimestamp(existingValue) === getTimestamp(requestValue);
  }

  return existingValue === requestValue;
};

export const getMatchingRecordId = (
  record: Partial<ObjectRecord>,
  conflictingFieldGroups: ConflictingFieldGroup[],
  existingRecords: PartialObjectRecordWithId[],
): string | undefined => {
  const matchingRecordIds = conflictingFieldGroups.reduce<string[]>(
    (acc, fieldGroup) => {
      const requestFieldValues = fieldGroup.conflictingProperties.flatMap(
        (conflictingProperty) => {
          const value = getValueFromPath(record, conflictingProperty.fullPath);

          return isDefined(value) ? [{ conflictingProperty, value }] : [];
        },
      );

      if (requestFieldValues.length < fieldGroup.conflictingProperties.length) {
        return acc;
      }

      const candidateRecords = fieldGroup.isIgnoringDeletedRecords
        ? existingRecords.filter(
            (existingRecord) => !isDefined(existingRecord.deletedAt),
          )
        : existingRecords;

      const matchingRecord = candidateRecords.find((existingRecord) =>
        requestFieldValues.every(({ conflictingProperty, value }) => {
          const existingFieldValue = getValueFromPath(
            existingRecord,
            conflictingProperty.fullPath,
          );

          return (
            isDefined(existingFieldValue) &&
            areConflictingFieldValuesEqual({
              fieldType: conflictingProperty.fieldType,
              existingValue: existingFieldValue,
              requestValue: value,
            })
          );
        }),
      );

      if (isDefined(matchingRecord)) {
        acc.push(matchingRecord.id);
      }

      return acc;
    },
    [],
  );

  if ([...new Set(matchingRecordIds)].length > 1) {
    const conflictingFieldsValues = conflictingFieldGroups
      .map((group) => {
        const values = group.conflictingProperties
          .map((conflictingProperty) => {
            const value = getValueFromPath(
              record,
              conflictingProperty.fullPath,
            );

            return isDefined(value)
              ? `${conflictingProperty.fullPath}: ${value}`
              : undefined;
          })
          .filter(isDefined);

        if (values.length === 0) {
          return undefined;
        }

        return `${group.baseFields.join(', ')} (${values.join(', ')})`;
      })
      .filter(isDefined)
      .join('; ');

    throw new CommonQueryRunnerException(
      `Multiple records found with the same unique field values for ${conflictingFieldsValues}. Cannot determine which record to update.`,
      CommonQueryRunnerExceptionCode.UPSERT_MULTIPLE_MATCHING_RECORDS_CONFLICT,
      {
        userFriendlyMessage: msg`Multiple records found with the same unique field values for ${conflictingFieldsValues}. Cannot determine which record to update.`,
      },
    );
  }

  return matchingRecordIds[0];
};
