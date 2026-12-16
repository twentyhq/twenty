import { defineSettingsMenuItem } from 'twenty-sdk/define';

import {
  MESSENGER_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  MESSENGER_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineSettingsMenuItem({
  universalIdentifier: MESSENGER_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  frontComponentUniversalIdentifier:
    MESSENGER_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  title: 'Sync',
  icon: 'IconRefresh',
  scope: 'USER',
});
