import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { toTelegramHandle } from 'src/logic-functions/utils/get-telegram-handle.util';

export const parseTelegramHandleOrThrow = (value: unknown): string => {
  const handle = isString(value) ? toTelegramHandle(value) : undefined;

  if (!isDefined(handle)) {
    throw new Error(
      `${JSON.stringify(value)} is not a Telegram username or user id. Use a username such as @jane_doe, or a numeric user id.`,
    );
  }

  return handle;
};
