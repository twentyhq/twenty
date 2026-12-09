import { isNonEmptyString } from '@sniptt/guards';

import { getLinkedinActionRecipientIdentifier } from 'src/logic-functions/utils/get-linkedin-action-recipient-identifier.util';

export const getLinkedinActionRecipientIdentifierOrThrow = (
  recipientProfileUrl: unknown,
): string => {
  const profileIdentifier =
    getLinkedinActionRecipientIdentifier(recipientProfileUrl);

  if (!isNonEmptyString(profileIdentifier)) {
    throw new Error(
      `"${String(recipientProfileUrl ?? '')}" is not a LinkedIn profile URL.`,
    );
  }

  return profileIdentifier;
};
