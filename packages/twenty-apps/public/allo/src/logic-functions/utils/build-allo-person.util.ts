import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';

import { type AlloPerson } from 'src/logic-functions/services/allo-api.service';
import { type PersonPhones } from 'src/logic-functions/utils/get-person-phone-digits.util';
import {
  getPersonPhones,
  type PersonPhone,
} from 'src/logic-functions/utils/get-person-phones.util';
import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

export type PushablePerson = PersonPhones & {
  name?: { firstName?: string | null; lastName?: string | null } | null;
  jobTitle?: string | null;
  emails?: {
    primaryEmail?: string | null;
    additionalEmails?: string[] | null;
  } | null;
};

const toTrimmedOrNull = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim();

  return isNonEmptyString(trimmed) ? trimmed : null;
};

// Allo only takes E.164, so a number saved without its calling code is left out
const toE164OrNull = ({ callingCode, number }: PersonPhone): string | null => {
  const callingCodeDigits = getPhoneDigits(callingCode);
  const numberDigits = getPhoneDigits(number);

  if (!isNonEmptyString(callingCodeDigits) || !isNonEmptyString(numberDigits)) {
    return null;
  }

  return `+${callingCodeDigits}${numberDigits}`;
};

export const buildAlloPerson = ({
  name,
  jobTitle,
  emails,
  phones,
}: PushablePerson): AlloPerson | null => {
  const firstName = toTrimmedOrNull(name?.firstName);
  const lastName = toTrimmedOrNull(name?.lastName);
  const phoneNumbers = [
    ...new Set(
      getPersonPhones({ phones }).map(toE164OrNull).filter(isNonEmptyString),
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
