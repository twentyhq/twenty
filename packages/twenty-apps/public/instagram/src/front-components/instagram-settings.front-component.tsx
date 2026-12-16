import { defineFrontComponent } from 'twenty-sdk/define';

import { INSTAGRAM_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { InstagramSettings } from 'src/front-components/components/InstagramSettings';

export default defineFrontComponent({
  universalIdentifier: INSTAGRAM_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'instagram-settings',
  description:
    'Instagram import, visibility and contact auto-creation of the member connection.',
  component: InstagramSettings,
});
