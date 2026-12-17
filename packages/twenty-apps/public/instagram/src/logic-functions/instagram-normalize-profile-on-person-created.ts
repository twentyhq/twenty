import { defineLogicFunction } from 'twenty-sdk/define';

import { INSTAGRAM_NORMALIZE_PROFILE_ON_PERSON_CREATED_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { normalizePersonInstagramProfiles } from 'src/logic-functions/utils/normalize-person-instagram-profiles.util';

export default defineLogicFunction({
  universalIdentifier:
    INSTAGRAM_NORMALIZE_PROFILE_ON_PERSON_CREATED_UNIVERSAL_IDENTIFIER,
  name: 'instagram-normalize-profile-on-person-created',
  description:
    'Rewrites the Instagram profile of a new person as an instagram.com link, so their earlier Instagram messages are matched to them.',
  databaseEventTriggerSettings: {
    eventName: 'person.created',
    batchMode: true,
  },
  handler: normalizePersonInstagramProfiles,
});
