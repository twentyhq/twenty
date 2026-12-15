import {
  isNonEmptyArray,
  isNonEmptyString,
  isString,
  isUndefined,
} from '@sniptt/guards';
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

const transformAdditionalEmailCategories = (
  additionalEmailCategories: unknown,
) => {
  if (!additionalEmailCategories) {
    return additionalEmailCategories;
  }

  try {
    const categoriesByEmail: unknown = isString(additionalEmailCategories)
      ? JSON.parse(additionalEmailCategories)
      : additionalEmailCategories;

    if (!isPlainObject(categoriesByEmail)) {
      return null;
    }

    const lowerCasedEntries = Object.entries(categoriesByEmail)
      .filter(
        (entry): entry is [string, string] =>
          isNonEmptyString(entry[0]) && isNonEmptyString(entry[1]),
      )
      .map(([email, category]) => [email.toLowerCase(), category]);

    return lowerCasedEntries.length > 0
      ? JSON.stringify(Object.fromEntries(lowerCasedEntries))
      : null;
  } catch {
    return additionalEmailCategories;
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
    ...(!isUndefined(value.primaryEmailCategory) && {
      primaryEmailCategory: isNonEmptyString(value.primaryEmailCategory)
        ? value.primaryEmailCategory
        : null,
    }),
    ...(!isUndefined(value.additionalEmailCategories) && {
      additionalEmailCategories: transformAdditionalEmailCategories(
        value.additionalEmailCategories,
      ),
    }),
  };
};
