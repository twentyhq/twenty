import { isNonEmptyString } from '@sniptt/guards';

import { getPersonPhones } from 'src/logic-functions/utils/get-person-phones.util';
import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

export type PersonPhones = {
  phones?: {
    primaryPhoneNumber?: string | null;
    primaryPhoneCallingCode?: string | null;
    additionalPhones?: Array<{
      number?: string | null;
      callingCode?: string | null;
    }> | null;
  } | null;
};

export const getPersonPhoneDigits = (person: PersonPhones): string[] =>
  getPersonPhones(person).flatMap(({ callingCode, number }) => {
    const numberDigits = getPhoneDigits(number);

    return isNonEmptyString(numberDigits)
      ? [getPhoneDigits(callingCode) + numberDigits]
      : [];
  });
