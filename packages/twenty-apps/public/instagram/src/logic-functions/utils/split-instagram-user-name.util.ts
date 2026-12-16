import { isDefined } from 'twenty-sdk/utils';

import { getInstagramUserName } from 'src/logic-functions/utils/get-instagram-user-name.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';
import { getInstagramUsername } from 'src/utils/get-instagram-username.util';

// Unipile falls back to the username when a profile has no name, which is not a name to save
export const splitInstagramUserName = (
  user: Pick<UnipileUser, 'display_name' | 'public_identifier'>,
): { firstName: string; lastName: string } | undefined => {
  const name = getInstagramUserName(user);

  const username = getInstagramUsername(user.public_identifier);

  if (
    !/\p{L}/u.test(name) ||
    (isDefined(username) && getInstagramUsername(name) === username)
  ) {
    return undefined;
  }

  const [firstName = '', ...lastNameParts] = name.split(/\s+/);

  return { firstName, lastName: lastNameParts.join(' ') };
};
