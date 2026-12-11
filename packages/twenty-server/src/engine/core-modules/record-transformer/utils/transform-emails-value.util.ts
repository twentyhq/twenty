import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';

type EmailsValue = {
  primaryEmail?: string | null;
  additionalEmails?: string[] | string | null;
};

type TransformedEmailsValue = {
  primaryEmail: string | null;
  additionalEmails: string[] | string | null | undefined;
};

export function transformEmailsValue(
  value: EmailsValue,
): TransformedEmailsValue;
export function transformEmailsValue(value: null): null;
export function transformEmailsValue(value: undefined): undefined;
export function transformEmailsValue(
  value: EmailsValue | null | undefined,
): TransformedEmailsValue | null | undefined;
export function transformEmailsValue(
  value: EmailsValue | null | undefined,
): TransformedEmailsValue | null | undefined {
  if (value === null || value === undefined) {
    return value;
  }

  let additionalEmails = value?.additionalEmails;
  const primaryEmail = isNonEmptyString(value?.primaryEmail)
    ? value.primaryEmail.toLowerCase()
    : null;

  if (additionalEmails) {
    try {
      const emailArray = (
        isNonEmptyString(additionalEmails)
          ? JSON.parse(additionalEmails)
          : additionalEmails
      ) as string[];

      additionalEmails = isNonEmptyArray(emailArray)
        ? JSON.stringify(emailArray.map((email) => email.toLowerCase()))
        : null;
    } catch {
      /* empty */
    }
  }

  return {
    primaryEmail,
    additionalEmails,
  };
}
