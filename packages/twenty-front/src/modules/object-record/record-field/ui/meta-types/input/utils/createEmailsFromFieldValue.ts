import { type EmailRecord } from '@/object-record/record-field/ui/meta-types/input/types/EmailRecord';
import { type FieldEmailsValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

const toEmailRecord = (
  email: string,
  category: string | null | undefined,
): EmailRecord => ({
  email,
  ...(isNonEmptyString(category) && { category }),
});

export const createEmailsFromFieldValue = (
  fieldValue: FieldEmailsValue | null | undefined,
): EmailRecord[] => {
  if (!isDefined(fieldValue)) {
    return [];
  }

  const primaryEmail = isNonEmptyString(fieldValue.primaryEmail)
    ? toEmailRecord(fieldValue.primaryEmail, fieldValue.primaryEmailCategory)
    : null;

  const additionalEmails = (fieldValue.additionalEmails ?? []).map((email) =>
    toEmailRecord(email, fieldValue.additionalEmailCategories?.[email]),
  );

  return [primaryEmail, ...additionalEmails].filter(isDefined);
};
