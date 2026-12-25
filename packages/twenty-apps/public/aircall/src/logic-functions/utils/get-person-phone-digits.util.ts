import { isNonEmptyString } from '@sniptt/guards';

import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

export type PersonPhones = {
  primaryPhoneNumber?: string | null;
  primaryPhoneCallingCode?: string | null;
  additionalPhones?:
    | { number?: string | null; callingCode?: string | null }[]
    | null;
};

export const getPersonPhoneDigits = (
  phones: PersonPhones | null | undefined,
): string[] =>
  [
    {
      number: phones?.primaryPhoneNumber,
      callingCode: phones?.primaryPhoneCallingCode,
    },
    ...(phones?.additionalPhones ?? []),
  ]
    .filter(({ number }) => isNonEmptyString(getPhoneDigits(number)))
    .map(
      ({ number, callingCode }) =>
        getPhoneDigits(callingCode) + getPhoneDigits(number),
    );
