import {
  defineCommandMenuItem,
  isSelectAll,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import {
  LINKEDIN_ENRICH_PEOPLE_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  LINKEDIN_ENRICH_PEOPLE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineCommandMenuItem({
  universalIdentifier:
    LINKEDIN_ENRICH_PEOPLE_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  availabilityObjectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  frontComponentUniversalIdentifier:
    LINKEDIN_ENRICH_PEOPLE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  label: 'Enrich with LinkedIn',
  availabilityType: 'RECORD_SELECTION',
  conditionalAvailabilityExpression: !isSelectAll,
});
