import { isDefined } from 'twenty-sdk/utils';

import { type InstagramCounterpart } from 'src/logic-functions/types/instagram-counterpart.type';
import { getInstagramProfileHandle } from 'src/logic-functions/utils/get-instagram-profile-handle.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

export const toInstagramCounterparts = (
  users: UnipileUser[],
): InstagramCounterpart[] =>
  users.flatMap((user) => {
    const handle = getInstagramProfileHandle(user);

    return isDefined(handle) ? [{ user, handle }] : [];
  });
