import { isDefined } from 'twenty-sdk/utils';

import { getMessengerUserName } from 'src/logic-functions/utils/get-messenger-user-name.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';
import { getMessengerUsername } from 'src/utils/get-messenger-username.util';

// Unipile falls back to the username when a profile has no name, which is not a name to save
export const splitMessengerUserName = (
  user: Pick<UnipileUser, 'display_name' | 'public_identifier'>,
): { firstName: string; lastName: string } | undefined => {
  const name = getMessengerUserName(user);

  const username = getMessengerUsername(user.public_identifier);

  if (
    !/\p{L}/u.test(name) ||
    (isDefined(username) && getMessengerUsername(name) === username)
  ) {
    return undefined;
  }

  const [firstName = '', ...lastNameParts] = name.split(/\s+/);

  return { firstName, lastName: lastNameParts.join(' ') };
};
