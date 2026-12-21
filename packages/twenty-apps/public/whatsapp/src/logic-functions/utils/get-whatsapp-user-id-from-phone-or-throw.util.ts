import { isNonEmptyString, isString } from '@sniptt/guards';

import { getWhatsappPhoneHandleFromNumber } from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';

export const getWhatsappUserIdFromPhoneOrThrow = (phone: unknown): string => {
  const handle = isString(phone)
    ? getWhatsappPhoneHandleFromNumber(phone)
    : undefined;

  if (!isNonEmptyString(handle)) {
    throw new Error(
      `${JSON.stringify(phone)} is not a phone number. Use its international form, such as +33 6 12 34 56 78.`,
    );
  }

  return `${handle.slice(1)}@s.whatsapp.net`;
};
