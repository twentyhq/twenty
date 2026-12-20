import { isNonEmptyString } from '@sniptt/guards';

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

export type PersonPhone = { digits: string; hasCallingCode: boolean };

export const getPersonPhones = ({ phones }: PersonPhones): PersonPhone[] =>
  [
    {
      callingCode: phones?.primaryPhoneCallingCode,
      number: phones?.primaryPhoneNumber,
    },
    ...(phones?.additionalPhones ?? []),
  ].flatMap(({ callingCode, number }) => {
    const callingCodeDigits = getPhoneDigits(callingCode);
    const numberDigits = getPhoneDigits(number);

    if (!isNonEmptyString(numberDigits)) {
      return [];
    }

    return [
      {
        digits: callingCodeDigits + numberDigits,
        hasCallingCode: isNonEmptyString(callingCodeDigits),
      },
    ];
  });
