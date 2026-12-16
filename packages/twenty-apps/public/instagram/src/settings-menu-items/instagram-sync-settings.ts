import { defineSettingsMenuItem } from 'twenty-sdk/define';

import {
  INSTAGRAM_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  INSTAGRAM_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineSettingsMenuItem({
  universalIdentifier: INSTAGRAM_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  frontComponentUniversalIdentifier:
    INSTAGRAM_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  title: 'Sync',
  icon: 'IconRefresh',
  scope: 'USER',
});
