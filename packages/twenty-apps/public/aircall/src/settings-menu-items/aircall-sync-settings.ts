import { defineSettingsMenuItem } from 'twenty-sdk/define';

import {
  AIRCALL_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  AIRCALL_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineSettingsMenuItem({
  universalIdentifier: AIRCALL_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  frontComponentUniversalIdentifier:
    AIRCALL_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  title: 'Sync',
  icon: 'IconRefresh',
  scope: 'WORKSPACE',
});
