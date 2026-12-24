import { type EmailRecord } from '@/object-record/record-field/ui/meta-types/input/types/EmailRecord';
import { type FieldEmailsValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isDefined } from 'twenty-shared/utils';

export const createFieldValueFromEmails = (
  emails: EmailRecord[],
): FieldEmailsValue => {
  const [primaryEmail, ...additionalEmails] = emails;
  const categoryByEmail = Object.fromEntries(
    emails.flatMap(({ email, category }) =>
      isDefined(category) ? [[email, category]] : [],
    ),
  );

  return {
    primaryEmail: primaryEmail?.email ?? '',
    additionalEmails: additionalEmails.map(({ email }) => email),
    categories:
      Object.keys(categoryByEmail).length > 0 ? categoryByEmail : null,
  };
};
