import { isDefined } from 'twenty-sdk/utils';

import { type TelegramCounterpart } from 'src/logic-functions/types/telegram-counterpart.type';
import { getTelegramHandle } from 'src/logic-functions/utils/get-telegram-handle.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

export const toTelegramCounterparts = (
  users: UnipileUser[],
): TelegramCounterpart[] =>
  users.flatMap((user) => {
    const handle = getTelegramHandle(user);

    return isDefined(handle) ? [{ user, handle }] : [];
  });
