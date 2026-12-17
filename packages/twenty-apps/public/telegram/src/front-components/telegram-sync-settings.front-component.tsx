import { defineFrontComponent } from 'twenty-sdk/define';

import { TELEGRAM_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { TelegramSyncSettings } from 'src/front-components/components/TelegramSyncSettings';

export default defineFrontComponent({
  universalIdentifier: TELEGRAM_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'telegram-sync-settings',
  description:
    'Telegram import, visibility and contact auto-creation of the member connection.',
  component: TelegramSyncSettings,
});
