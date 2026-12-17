import { defineLogicFunction } from 'twenty-sdk/define';

import { LINKEDIN_NORMALIZE_LINK_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { normalizePersonLinkedinLinks } from 'src/logic-functions/utils/normalize-person-linkedin-links.util';

export default defineLogicFunction({
  universalIdentifier:
    LINKEDIN_NORMALIZE_LINK_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-normalize-link-on-person-updated',
  description:
    'Rewrites an edited LinkedIn profile link that carries a country subdomain, a query or a subpage as a www.linkedin.com/in link, so the person is matched to their LinkedIn messages.',
  databaseEventTriggerSettings: {
    eventName: 'person.updated',
    updatedFields: ['linkedinLink'],
    batchMode: true,
  },
  handler: normalizePersonLinkedinLinks,
});
