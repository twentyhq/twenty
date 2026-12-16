import {
  defineCommandMenuItem,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import {
  ALLO_DIALER_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  ALLO_DIALER_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

// One item keeps a single dialer instance: running it again on another person
// hands the mounted dialer the new selection.
export default defineCommandMenuItem({
  universalIdentifier: ALLO_DIALER_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  label: 'Call with Allo',
  shortLabel: 'Call',
  icon: 'IconPhone',
  isPinned: true,
  availabilityType: 'RECORD_SELECTION',
  availabilityObjectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  frontComponentUniversalIdentifier:
    ALLO_DIALER_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
});
