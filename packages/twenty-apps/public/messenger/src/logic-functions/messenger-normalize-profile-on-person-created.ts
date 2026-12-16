import { defineLogicFunction } from 'twenty-sdk/define';

import { MESSENGER_NORMALIZE_PROFILE_ON_PERSON_CREATED_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { normalizePersonMessengerProfiles } from 'src/logic-functions/utils/normalize-person-messenger-profiles.util';

export default defineLogicFunction({
  universalIdentifier:
    MESSENGER_NORMALIZE_PROFILE_ON_PERSON_CREATED_UNIVERSAL_IDENTIFIER,
  name: 'messenger-normalize-profile-on-person-created',
  description:
    'Rewrites the Messenger profile of a new person as a facebook.com link, so their earlier Messenger messages are matched to them.',
  databaseEventTriggerSettings: {
    eventName: 'person.created',
    batchMode: true,
  },
  handler: normalizePersonMessengerProfiles,
});
