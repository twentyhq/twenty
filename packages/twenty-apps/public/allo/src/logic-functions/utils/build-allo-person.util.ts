import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';

import { type AlloPerson } from 'src/logic-functions/services/allo-api.service';
import {
  getPersonPhones,
  type PersonPhones,
} from 'src/logic-functions/utils/get-person-phones.util';

export type PushablePerson = PersonPhones & {
  name?: { firstName?: string | null; lastName?: string | null } | null;
  jobTitle?: string | null;
  emails?: {
    primaryEmail?: string | null;
    additionalEmails?: string[] | null;
  } | null;
};

export type PushablePersonRecord = PushablePerson & { id: string };

const toTrimmedOrNull = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim();

  return isNonEmptyString(trimmed) ? trimmed : null;
};

export const buildAlloPerson = ({
  name,
  jobTitle,
  emails,
  phones,
}: PushablePerson): AlloPerson | null => {
  const firstName = toTrimmedOrNull(name?.firstName);
  const lastName = toTrimmedOrNull(name?.lastName);
  // Allo only takes E.164, so a number saved without its calling code is left out
  const phoneNumbers = [
    ...new Set(
      getPersonPhones({ phones })
        .filter(({ hasCallingCode }) => hasCallingCode)
        .map(({ digits }) => `+${digits}`),
    ),
  ];

  if (
    !isNonEmptyArray(phoneNumbers) ||
    (!isNonEmptyString(firstName) && !isNonEmptyString(lastName))
  ) {
    return null;
  }

  return {
    firstName,
    lastName,
    jobTitle: toTrimmedOrNull(jobTitle),
    phoneNumbers,
    emails: [
      ...new Set(
        [emails?.primaryEmail, ...(emails?.additionalEmails ?? [])]
          .map(toTrimmedOrNull)
          .filter(isNonEmptyString),
      ),
    ],
  };
};
