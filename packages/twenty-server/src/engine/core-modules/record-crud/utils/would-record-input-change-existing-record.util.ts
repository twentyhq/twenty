import { isDate, isNumber, isString } from '@sniptt/guards';
import { type ObjectRecord } from 'twenty-shared/types';
import { fastDeepEqual, isDefined, isPlainObject } from 'twenty-shared/utils';

import { type PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';

const IGNORED_INPUT_KEYS = ['id', 'createdBy', 'updatedBy'];

const getTimestamp = (value: unknown): number =>
  isDate(value) ? value.getTime() : Date.parse(String(value));

const isEmptyValue = (value: unknown): boolean =>
  !isDefined(value) ||
  value === '' ||
  (Array.isArray(value) && value.length === 0);

const isDateOrDateString = (value: unknown): value is string | Date =>
  isDate(value) || isString(value);

const isInputValueHeldByExistingValue = ({
  inputValue,
  existingValue,
}: {
  inputValue: unknown;
  existingValue: unknown;
}): boolean => {
  if (isEmptyValue(inputValue)) {
    return isEmptyValue(existingValue);
  }

  if (isDate(inputValue) || isDate(existingValue)) {
    return (
      isDateOrDateString(inputValue) &&
      isDateOrDateString(existingValue) &&
      new Date(inputValue).getTime() === new Date(existingValue).getTime()
    );
  }

  if (isPlainObject(inputValue)) {
    return (
      isPlainObject(existingValue) &&
      Object.entries(inputValue).every(([key, nestedInputValue]) =>
        isInputValueHeldByExistingValue({
          inputValue: nestedInputValue,
          existingValue: existingValue[key],
        }),
      )
    );
  }

  if (isNumber(inputValue) || isNumber(existingValue)) {
    return Number(inputValue) === Number(existingValue);
  }

  return fastDeepEqual(inputValue, existingValue);
};

export const wouldRecordInputChangeExistingRecord = ({
  recordInput,
  existingRecord,
}: {
  recordInput: Partial<ObjectRecord>;
  existingRecord: PartialObjectRecordWithId;
}): boolean =>
  isDefined(existingRecord.deletedAt) ||
  Object.entries(recordInput).some(
    ([key, inputValue]) =>
      !IGNORED_INPUT_KEYS.includes(key) &&
      inputValue !== undefined &&
      !isInputValueHeldByExistingValue({
        inputValue,
        existingValue: existingRecord[key],
      }),
  );
