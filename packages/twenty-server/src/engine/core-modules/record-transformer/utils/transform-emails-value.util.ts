import { isNonEmptyArray, isNonEmptyString, isString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

const transformAdditionalEmails = (additionalEmails: unknown) => {
  if (!additionalEmails) {
    return additionalEmails;
  }

  try {
    const emails: unknown = isString(additionalEmails)
      ? JSON.parse(additionalEmails)
      : additionalEmails;

    return isNonEmptyArray(emails)
      ? JSON.stringify(
          emails.filter(isString).map((email) => email.toLowerCase()),
        )
      : null;
  } catch {
    return additionalEmails;
  }
};

export const transformEmailsValue = (value: unknown) => {
  if (!isPlainObject(value)) {
    return value;
  }

  return {
    primaryEmail: isNonEmptyString(value.primaryEmail)
      ? value.primaryEmail.toLowerCase()
      : null,
    additionalEmails: transformAdditionalEmails(value.additionalEmails),
  };
};
