import { kv } from 'twenty-sdk/logic-function';

import { DEFAULT_INSTAGRAM_SETTINGS } from 'src/constants/default-instagram-settings.constant';
import { getInstagramConnectionKvKey } from 'src/logic-functions/utils/get-instagram-connection-kv-key.util';
import { type InstagramSettings } from 'src/types/instagram-settings.type';

export const getInstagramSettings = async (
  connectedAccountId: string,
): Promise<InstagramSettings> => {
  const storedSettings = await kv.get<Partial<InstagramSettings>>(
    getInstagramConnectionKvKey({ kind: 'settings', connectedAccountId }),
  );

  return { ...DEFAULT_INSTAGRAM_SETTINGS, ...storedSettings };
};
