import { type EmailRecord } from '@/object-record/record-field/ui/meta-types/input/types/EmailRecord';
import { type FieldEmailsValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

export const createEmailsFromFieldValue = (
  fieldValue: FieldEmailsValue | null | undefined,
): EmailRecord[] => {
  if (!isDefined(fieldValue)) {
    return [];
  }

  const emails = [
    fieldValue.primaryEmail,
    ...(fieldValue.additionalEmails ?? []),
  ].filter(isNonEmptyString);

  return emails.map((email) => {
    const category = fieldValue.categories?.[email];

    return {
      email,
      ...(isNonEmptyString(category) && { category }),
    };
  });
};
