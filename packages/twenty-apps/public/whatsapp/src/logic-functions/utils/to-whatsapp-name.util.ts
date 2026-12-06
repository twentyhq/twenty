import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { getWhatsappPhoneHandle } from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';

// Unipile labels an account with no name by its phone number, which is the handle, not a name
export const toWhatsappName = (
  label: string | undefined,
): string | undefined => {
  const name = label?.trim();

  return isNonEmptyString(name) &&
    !isDefined(getWhatsappPhoneHandle({ id: name }))
    ? name
    : undefined;
};
