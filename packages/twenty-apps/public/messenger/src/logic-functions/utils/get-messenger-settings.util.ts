import { kv } from 'twenty-sdk/logic-function';

import { DEFAULT_MESSENGER_SETTINGS } from 'src/constants/messenger-settings.constant';
import { getMessengerConnectionKvKey } from 'src/logic-functions/utils/get-messenger-connection-kv-key.util';
import { type MessengerSettings } from 'src/types/messenger-settings.type';

export const getMessengerSettings = async (
  connectedAccountId: string,
): Promise<MessengerSettings> => {
  const storedSettings = await kv.get<Partial<MessengerSettings>>(
    getMessengerConnectionKvKey({ kind: 'settings', connectedAccountId }),
  );

  return { ...DEFAULT_MESSENGER_SETTINGS, ...storedSettings };
};
