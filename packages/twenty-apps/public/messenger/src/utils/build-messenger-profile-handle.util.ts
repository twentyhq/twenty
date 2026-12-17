import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_PROFILE_BASE_URL } from 'src/constants/messenger-unipile.constant';
import { getMessengerUsername } from 'src/utils/get-messenger-username.util';

export const buildMessengerProfileHandle = (
  value: string | null | undefined,
): string | undefined => {
  const username = getMessengerUsername(value);

  return isDefined(username)
    ? `${MESSENGER_PROFILE_BASE_URL}${username}`
    : undefined;
};
