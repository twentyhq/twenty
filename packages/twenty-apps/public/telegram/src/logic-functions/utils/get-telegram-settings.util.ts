import { kv } from 'twenty-sdk/logic-function';

import { DEFAULT_TELEGRAM_SETTINGS } from 'src/constants/default-telegram-settings.constant';
import { getTelegramConnectionKvKey } from 'src/logic-functions/utils/get-telegram-connection-kv-key.util';
import { type TelegramSettings } from 'src/types/telegram-settings.type';

export const getTelegramSettings = async (
  connectedAccountId: string,
): Promise<TelegramSettings> => {
  const storedSettings = await kv.get<Partial<TelegramSettings>>(
    getTelegramConnectionKvKey({ kind: 'settings', connectedAccountId }),
  );

  return { ...DEFAULT_TELEGRAM_SETTINGS, ...storedSettings };
};
