import { isNonEmptyString } from '@sniptt/guards';

import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

// Same +digits form as the server's canonicalizePersonHandle, so handles match people
export const normalizePhoneHandle = (
  phoneNumber: string | null,
): string | null => {
  if (!isNonEmptyString(phoneNumber)) {
    return null;
  }

  const digits = getPhoneDigits(phoneNumber);

  return isNonEmptyString(digits) ? `+${digits}` : null;
};
