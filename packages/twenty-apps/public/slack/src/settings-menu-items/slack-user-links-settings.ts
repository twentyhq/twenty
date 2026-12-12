import { defineSettingsMenuItem } from 'twenty-sdk/define';

import { SLACK_USER_LINKS_SETTINGS_MENU_ITEM_SLUG } from 'src/constants/slack-user-links-settings-menu-item-slug.constant';
import {
  SLACK_USER_LINKS_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  SLACK_USER_LINKS_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineSettingsMenuItem({
  universalIdentifier: SLACK_USER_LINKS_SETTINGS_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  frontComponentUniversalIdentifier:
    SLACK_USER_LINKS_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  title: 'Settings',
  slug: SLACK_USER_LINKS_SETTINGS_MENU_ITEM_SLUG,
  icon: 'IconAdjustments',
});
