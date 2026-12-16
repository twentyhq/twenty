import { defineSettingsFrontComponent } from 'twenty-sdk/define';

import { SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GoogleChatSettings } from 'src/front-components/components/GoogleChatSettings';

export default defineSettingsFrontComponent({
  universalIdentifier: SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-settings',
  description:
    'Connect a Google Workspace organization and review the Google Chat accounts linked in this workspace.',
  component: GoogleChatSettings,
});
