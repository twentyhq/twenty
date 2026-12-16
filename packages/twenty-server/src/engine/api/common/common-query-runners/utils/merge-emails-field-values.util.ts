import { isNonEmptyString, isString } from '@sniptt/guards';
import { type EmailsMetadata } from 'twenty-shared/types';
import { parseJson } from 'twenty-shared/utils';

import { sortPriorityRecordFirst } from 'src/engine/api/common/common-query-runners/utils/sort-priority-record-first.util';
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

  sortPriorityRecordFirst({
    records: recordsWithValues,
    priorityRecordId,
  }).forEach((record) => {
    const categoriesOfRecord = isString(record.value.categories)
      ? parseJson<Record<string, string>>(record.value.categories)
      : record.value.categories;

    Object.entries(categoriesOfRecord ?? {}).forEach(([email, category]) => {
      categoryByEmail[email] ??= category;
    });
  });

  recordsWithValues.forEach((record) => {
    if (hasRecordFieldValue(record.value.primaryEmail)) {
      allEmails.push(record.value.primaryEmail);
    }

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

  const categories = Object.fromEntries(
    [primaryEmail, ...uniqueEmails]
      .filter((email) => isNonEmptyString(categoryByEmail[email]))
      .map((email) => [email, categoryByEmail[email]]),
  );

  return {
    primaryEmail,
    additionalEmails: uniqueEmails.length > 0 ? uniqueEmails : null,
    ...(Object.keys(categories).length > 0 && { categories }),
  };
};
