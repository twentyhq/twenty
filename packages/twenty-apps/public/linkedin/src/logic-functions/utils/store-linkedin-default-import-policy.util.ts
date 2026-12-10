import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { DEFAULT_LINKEDIN_SETTINGS } from 'src/constants/default-linkedin-settings.constant';
import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';
import { type LinkedinSettings } from 'src/types/linkedin-settings.type';

// Stored so the upgrade post-install never mistakes a new connection for one made before the default changed
export const storeLinkedinDefaultImportPolicy = async (
  connectedAccountId: string,
): Promise<void> => {
  const settingsKey = getLinkedinConnectionKvKey({
    kind: 'settings',
    connectedAccountId,
  });
  const storedSettings = await kv.get<Partial<LinkedinSettings>>(settingsKey);

  if (isDefined(storedSettings?.importPolicy)) {
    return;
  }

  await kv.set(settingsKey, {
    ...storedSettings,
    importPolicy: DEFAULT_LINKEDIN_SETTINGS.importPolicy,
  });
};
