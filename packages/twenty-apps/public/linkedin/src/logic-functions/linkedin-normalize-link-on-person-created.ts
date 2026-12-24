import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { LINKEDIN_NORMALIZE_LINK_ON_PERSON_CREATED_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { normalizePersonLinkedinLinks } from 'src/logic-functions/utils/normalize-person-linkedin-links.util';

const PERSON = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person;

export default defineLogicFunction({
  universalIdentifier:
    LINKEDIN_NORMALIZE_LINK_ON_PERSON_CREATED_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-normalize-link-on-person-created',
  description:
    'Rewrites a LinkedIn profile link of a new person that carries a country subdomain, a query or a subpage as a www.linkedin.com/in link, so their earlier LinkedIn messages are matched to them.',
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: PERSON.universalIdentifier,
    action: 'created',
    batchMode: true,
  },
  handler: normalizePersonLinkedinLinks,
});
