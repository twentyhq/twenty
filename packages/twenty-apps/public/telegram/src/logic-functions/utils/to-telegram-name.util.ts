import { isNonEmptyString } from '@sniptt/guards';

import { isTelegramUserIdHandle } from 'src/logic-functions/utils/get-telegram-handle.util';

// Unipile labels an account with no name by its user id, which is the handle, not a name
export const toTelegramName = (
  label: string | undefined,
): string | undefined => {
  const name = label?.trim();

  return isNonEmptyString(name) && !isTelegramUserIdHandle(name)
    ? name
    : undefined;
};
