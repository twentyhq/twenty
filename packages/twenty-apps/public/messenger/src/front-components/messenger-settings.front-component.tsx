import { defineFrontComponent } from 'twenty-sdk/define';

import { MESSENGER_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { MessengerSettings } from 'src/front-components/components/MessengerSettings';

export default defineFrontComponent({
  universalIdentifier: MESSENGER_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'messenger-settings',
  description:
    'Messenger import, visibility and contact auto-creation of the member connection.',
  component: MessengerSettings,
});
