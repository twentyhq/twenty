import { isNonEmptyString } from '@sniptt/guards';

import { getLinkedinProfileIdentifier } from 'src/logic-functions/utils/get-linkedin-profile-identifier.util';

export const getLinkedinActionRecipientIdentifier = (
  recipientProfileUrl: string | undefined,
): string | null => {
  const value = recipientProfileUrl?.trim() ?? '';

  if (value.includes('/')) {
    return getLinkedinProfileIdentifier(value);
  }

  return isNonEmptyString(value) ? value : null;
};
