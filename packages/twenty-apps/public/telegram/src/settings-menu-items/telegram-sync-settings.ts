import { defineSettingsMenuItem } from 'twenty-sdk/define';

import {
  TELEGRAM_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  TELEGRAM_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineSettingsMenuItem({
  universalIdentifier: TELEGRAM_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  frontComponentUniversalIdentifier:
    TELEGRAM_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  title: 'Sync',
  icon: 'IconRefresh',
  scope: 'USER',
});
