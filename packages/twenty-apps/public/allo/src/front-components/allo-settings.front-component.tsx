import { defineFrontComponent } from 'twenty-sdk/define';

import { ALLO_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AlloSettings } from 'src/front-components/components/AlloSettings';

export default defineFrontComponent({
  universalIdentifier: ALLO_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'allo-settings',
  description: 'Contact auto-creation and people matching of the Allo calls.',
  component: AlloSettings,
});
