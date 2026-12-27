import { defineSettingsMenuItem } from 'twenty-sdk/define';

import {
  ALLO_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  ALLO_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineSettingsMenuItem({
  universalIdentifier: ALLO_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  frontComponentUniversalIdentifier:
    ALLO_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  title: 'Sync',
  icon: 'IconRefresh',
  scope: 'WORKSPACE',
});
