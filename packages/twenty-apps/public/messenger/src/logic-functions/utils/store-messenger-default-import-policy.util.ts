import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { DEFAULT_MESSENGER_SETTINGS } from 'src/constants/messenger-settings.constant';
import { getMessengerConnectionKvKey } from 'src/logic-functions/utils/get-messenger-connection-kv-key.util';
import { type MessengerSettings } from 'src/types/messenger-settings.type';

export const storeMessengerDefaultImportPolicy = async (
  connectedAccountId: string,
): Promise<void> => {
  const settingsKey = getMessengerConnectionKvKey({
    kind: 'settings',
    connectedAccountId,
  });
  const storedSettings = await kv.get<Partial<MessengerSettings>>(settingsKey);

  if (isDefined(storedSettings?.importPolicy)) {
    return;
  }

  await kv.set(settingsKey, {
    ...storedSettings,
    importPolicy: DEFAULT_MESSENGER_SETTINGS.importPolicy,
  });
};
