import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { DEFAULT_WHATSAPP_SETTINGS } from 'src/constants/default-whatsapp-settings.constant';
import { getWhatsappConnectionKvKey } from 'src/logic-functions/utils/get-whatsapp-connection-kv-key.util';
import { type WhatsappSettings } from 'src/types/whatsapp-settings.type';

// Stored so the upgrade post-install never mistakes a new connection for one made before the default changed
export const storeWhatsappDefaultImportPolicy = async (
  connectedAccountId: string,
): Promise<void> => {
  const settingsKey = getWhatsappConnectionKvKey({
    kind: 'settings',
    connectedAccountId,
  });
  const storedSettings = await kv.get<Partial<WhatsappSettings>>(settingsKey);

  if (isDefined(storedSettings?.importPolicy)) {
    return;
  }

  await kv.set(settingsKey, {
    ...storedSettings,
    importPolicy: DEFAULT_WHATSAPP_SETTINGS.importPolicy,
  });
};
