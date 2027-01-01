import { isNonEmptyString } from '@sniptt/guards';

import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

// The +digits form that Twenty uses to compare phone handles
export const buildPhoneHandle = (phoneNumber: string | null): string | null => {
  const digits = getPhoneDigits(phoneNumber);

  return isNonEmptyString(digits) ? `+${digits}` : null;
};
