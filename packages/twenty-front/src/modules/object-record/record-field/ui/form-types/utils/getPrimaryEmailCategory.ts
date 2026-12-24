import { type FieldEmailsValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isNonEmptyString } from '@sniptt/guards';

// The key can be a variable like {{trigger.email}}, so it's kept as typed; the server lowercases it once resolved
export const getPrimaryEmailCategory = (
  emailsValue:
    | Pick<FieldEmailsValue, 'primaryEmail' | 'categories'>
    | undefined,
) => {
  const primaryEmail = emailsValue?.primaryEmail;

  if (!isNonEmptyString(primaryEmail)) {
    return null;
  }

  return (
    emailsValue?.categories?.[primaryEmail] ??
    emailsValue?.categories?.[primaryEmail.toLowerCase()] ??
    null
  );
};
