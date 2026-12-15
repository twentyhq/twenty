import { isNonEmptyString, isString } from '@sniptt/guards';
import { type EmailsMetadata } from 'twenty-shared/types';
import { parseJson } from 'twenty-shared/utils';

import { hasRecordFieldValue } from 'src/engine/api/common/utils/has-record-field-value.util';
import { parseArrayOrJsonStringToArray } from 'src/engine/api/graphql/graphql-query-runner/utils/parse-additional-items.util';

export const mergeEmailsFieldValues = (
  recordsWithValues: { value: EmailsMetadata; recordId: string }[],
  priorityRecordId: string,
): EmailsMetadata => {
  if (recordsWithValues.length === 0) {
    return {
      primaryEmail: '',
      additionalEmails: null,
    };
  }

  let primaryEmail = '';
  const priorityRecord = recordsWithValues.find(
    (record) => record.recordId === priorityRecordId,
  );

  if (
    priorityRecord &&
    hasRecordFieldValue(priorityRecord.value.primaryEmail)
  ) {
    primaryEmail = priorityRecord.value.primaryEmail;
  } else {
    const fallbackRecord = recordsWithValues.find((record) =>
      hasRecordFieldValue(record.value.primaryEmail),
    );

    primaryEmail = fallbackRecord?.value.primaryEmail || '';
  }

  const allEmails: string[] = [];
  const categoryByEmail: Record<string, string> = {};

  recordsWithValues.forEach((record) => {
    if (hasRecordFieldValue(record.value.primaryEmail)) {
      allEmails.push(record.value.primaryEmail);

      if (isNonEmptyString(record.value.primaryEmailCategory)) {
        categoryByEmail[record.value.primaryEmail] ??=
          record.value.primaryEmailCategory;
      }
    }

    const additionalEmailCategoriesOfRecord = isString(
      record.value.additionalEmailCategories,
    )
      ? parseJson<Record<string, string>>(
          record.value.additionalEmailCategories,
        )
      : record.value.additionalEmailCategories;

    Object.entries(additionalEmailCategoriesOfRecord ?? {}).forEach(
      ([email, category]) => {
        categoryByEmail[email] ??= category;
      },
    );

    const additionalEmails = parseArrayOrJsonStringToArray<string>(
      record.value.additionalEmails,
    );

    allEmails.push(
      ...additionalEmails.filter((email) => hasRecordFieldValue(email)),
    );
  });

  const uniqueEmails = Array.from(new Set(allEmails)).filter(
    (email) => email !== primaryEmail,
  );

  const additionalEmailCategories = Object.fromEntries(
    uniqueEmails
      .filter((email) => isNonEmptyString(categoryByEmail[email]))
      .map((email) => [email, categoryByEmail[email]]),
  );

  return {
    primaryEmail,
    primaryEmailCategory: categoryByEmail[primaryEmail] ?? null,
    additionalEmails: uniqueEmails.length > 0 ? uniqueEmails : null,
    additionalEmailCategories:
      Object.keys(additionalEmailCategories).length > 0
        ? additionalEmailCategories
        : null,
  };
};
