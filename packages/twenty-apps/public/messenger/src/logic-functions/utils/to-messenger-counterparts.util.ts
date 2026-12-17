import { isDefined } from 'twenty-sdk/utils';

import { type MessengerCounterpart } from 'src/logic-functions/types/messenger-counterpart.type';
import { getMessengerProfileHandle } from 'src/logic-functions/utils/get-messenger-profile-handle.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

export const toMessengerCounterparts = (
  users: UnipileUser[],
): MessengerCounterpart[] =>
  users.flatMap((user) => {
    const handle = getMessengerProfileHandle(user);

    return isDefined(handle) ? [{ user, handle }] : [];
  });
