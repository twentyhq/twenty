import { isNonEmptyString, isString } from '@sniptt/guards';

import { getLinkedinProfileIdentifier } from 'src/logic-functions/utils/get-linkedin-profile-identifier.util';

export const getLinkedinActionRecipientIdentifier = (
  recipientProfileUrl: unknown,
): string | null => {
  const value = isString(recipientProfileUrl) ? recipientProfileUrl.trim() : '';

  if (value.includes('/')) {
    return getLinkedinProfileIdentifier(value);
  }

  return isNonEmptyString(value) ? value : null;
};
