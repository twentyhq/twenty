import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { DEFAULT_INSTAGRAM_SETTINGS } from 'src/constants/default-instagram-settings.constant';
import { getInstagramConnectionKvKey } from 'src/logic-functions/utils/get-instagram-connection-kv-key.util';
import { type InstagramSettings } from 'src/types/instagram-settings.type';

export const storeInstagramDefaultImportPolicy = async (
  connectedAccountId: string,
): Promise<void> => {
  const settingsKey = getInstagramConnectionKvKey({
    kind: 'settings',
    connectedAccountId,
  });
  const storedSettings = await kv.get<Partial<InstagramSettings>>(settingsKey);

  if (isDefined(storedSettings?.importPolicy)) {
    return;
  }

  await kv.set(settingsKey, {
    ...storedSettings,
    importPolicy: DEFAULT_INSTAGRAM_SETTINGS.importPolicy,
  });
};
