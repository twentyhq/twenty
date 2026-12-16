import { isNonEmptyString } from '@sniptt/guards';
import { type CountryCode } from 'libphonenumber-js';
import uniqBy from 'lodash.uniqby';
import {
  type AdditionalPhoneMetadata,
  type PhonesMetadata,
} from 'twenty-shared/types';

import { sortPriorityRecordFirst } from 'src/engine/api/common/common-query-runners/utils/sort-priority-record-first.util';
import { hasRecordFieldValue } from 'src/engine/api/common/utils/has-record-field-value.util';

export const mergePhonesFieldValues = (
  recordsWithValues: { value: PhonesMetadata; recordId: string }[],
  priorityRecordId: string,
): PhonesMetadata => {
  if (recordsWithValues.length === 0) {
    return {
      primaryPhoneNumber: '',
      primaryPhoneCountryCode: 'US',
      primaryPhoneCallingCode: '',
      additionalPhones: null,
    };
  }

  let primaryPhoneNumber = '';
  let primaryPhoneCountryCode: CountryCode | null = null;
  let primaryPhoneCallingCode = '';
  let primaryPhoneCategory: string | null = null;

  const priorityRecord = recordsWithValues.find(
    (record) => record.recordId === priorityRecordId,
  );

  if (
    priorityRecord &&
    hasRecordFieldValue(priorityRecord.value.primaryPhoneNumber)
  ) {
    primaryPhoneNumber = priorityRecord.value.primaryPhoneNumber;
    primaryPhoneCountryCode = priorityRecord.value.primaryPhoneCountryCode;
    primaryPhoneCallingCode = priorityRecord.value.primaryPhoneCallingCode;
    primaryPhoneCategory = priorityRecord.value.primaryPhoneCategory ?? null;
  } else {
    const fallbackRecord = recordsWithValues.find((record) =>
      hasRecordFieldValue(record.value.primaryPhoneNumber),
    );

    if (fallbackRecord) {
      primaryPhoneNumber = fallbackRecord.value.primaryPhoneNumber;
      primaryPhoneCountryCode = fallbackRecord.value.primaryPhoneCountryCode;
      primaryPhoneCallingCode = fallbackRecord.value.primaryPhoneCallingCode;
      primaryPhoneCategory = fallbackRecord.value.primaryPhoneCategory ?? null;
    }
  }

  const allPhones: AdditionalPhoneMetadata[] = [];

  recordsWithValues.forEach((record) => {
    if (hasRecordFieldValue(record.value.primaryPhoneNumber)) {
      allPhones.push({
        number: record.value.primaryPhoneNumber,
        countryCode: record.value.primaryPhoneCountryCode,
        callingCode: record.value.primaryPhoneCallingCode,
      });
    }

    if (Array.isArray(record.value.additionalPhones)) {
      allPhones.push(
        ...record.value.additionalPhones.filter((phone) =>
          hasRecordFieldValue(phone.number),
        ),
      );
    }
  });

  const categoryByNumber: Record<string, string> = {};

  sortPriorityRecordFirst(recordsWithValues, priorityRecordId).forEach(
    (record) => {
      const phonesOfRecord = [
        {
          number: record.value.primaryPhoneNumber,
          category: record.value.primaryPhoneCategory,
        },
        ...(Array.isArray(record.value.additionalPhones)
          ? record.value.additionalPhones
          : []),
      ];

      phonesOfRecord.forEach(({ number, category }) => {
        if (isNonEmptyString(number) && isNonEmptyString(category)) {
          categoryByNumber[number] ??= category;
        }
      });
    },
  );

  const uniquePhones = uniqBy(allPhones, 'number')
    .filter((phone) => phone.number !== primaryPhoneNumber)
    .map(({ category: _category, ...phone }) => ({
      ...phone,
      ...(isNonEmptyString(categoryByNumber[phone.number]) && {
        category: categoryByNumber[phone.number],
      }),
    }));

  return {
    primaryPhoneNumber,
    primaryPhoneCountryCode: primaryPhoneCountryCode!,
    primaryPhoneCallingCode,
    primaryPhoneCategory,
    additionalPhones: uniquePhones.length > 0 ? uniquePhones : null,
  };
};
