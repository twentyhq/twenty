import { defineLogicFunction } from 'twenty-sdk/define';

import { MESSENGER_NORMALIZE_PROFILE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { normalizePersonMessengerProfiles } from 'src/logic-functions/utils/normalize-person-messenger-profiles.util';

export default defineLogicFunction({
  universalIdentifier:
    MESSENGER_NORMALIZE_PROFILE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER,
  name: 'messenger-normalize-profile-on-person-updated',
  description:
    'Rewrites an edited Messenger profile as a facebook.com link, so the person is matched to their Messenger messages.',
  databaseEventTriggerSettings: {
    eventName: 'person.updated',
    updatedFields: ['messengerProfile'],
    batchMode: true,
  },
  handler: normalizePersonMessengerProfiles,
});
