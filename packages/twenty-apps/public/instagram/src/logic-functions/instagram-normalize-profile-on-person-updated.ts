import { defineLogicFunction } from 'twenty-sdk/define';

import { INSTAGRAM_NORMALIZE_PROFILE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { normalizePersonInstagramProfiles } from 'src/logic-functions/utils/normalize-person-instagram-profiles.util';

export default defineLogicFunction({
  universalIdentifier:
    INSTAGRAM_NORMALIZE_PROFILE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER,
  name: 'instagram-normalize-profile-on-person-updated',
  description:
    'Rewrites an edited Instagram profile as an instagram.com link, so the person is matched to their Instagram messages.',
  databaseEventTriggerSettings: {
    eventName: 'person.updated',
    updatedFields: ['instagramProfile'],
    batchMode: true,
  },
  handler: normalizePersonInstagramProfiles,
});
