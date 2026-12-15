import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { DEFAULT_TELEGRAM_SETTINGS } from 'src/constants/default-telegram-settings.constant';
import { getTelegramConnectionKvKey } from 'src/logic-functions/utils/get-telegram-connection-kv-key.util';
import { type TelegramSettings } from 'src/types/telegram-settings.type';

// Stored so the upgrade post-install never mistakes a new connection for one made before the default changed
export const storeTelegramDefaultImportPolicy = async (
  connectedAccountId: string,
): Promise<void> => {
  const settingsKey = getTelegramConnectionKvKey({
    kind: 'settings',
    connectedAccountId,
  });
  const storedSettings = await kv.get<Partial<TelegramSettings>>(settingsKey);

  if (isDefined(storedSettings?.importPolicy)) {
    return;
  }

  await kv.set(settingsKey, {
    ...storedSettings,
    importPolicy: DEFAULT_TELEGRAM_SETTINGS.importPolicy,
  });
};
