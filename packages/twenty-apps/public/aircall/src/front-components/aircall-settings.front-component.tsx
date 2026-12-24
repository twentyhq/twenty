import { defineFrontComponent } from 'twenty-sdk/define';

import { AIRCALL_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallSettings } from 'src/front-components/components/AircallSettings';

export default defineFrontComponent({
  universalIdentifier: AIRCALL_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'aircall-settings',
  description: 'Contact auto-creation and people matching.',
  component: AircallSettings,
});
