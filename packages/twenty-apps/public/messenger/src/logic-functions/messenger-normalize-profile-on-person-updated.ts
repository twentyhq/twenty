import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import {
  MESSENGER_NORMALIZE_PROFILE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER,
  PERSON_MESSENGER_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { normalizePersonMessengerProfiles } from 'src/logic-functions/utils/normalize-person-messenger-profiles.util';

const PERSON = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person;

export default defineLogicFunction({
  universalIdentifier:
    MESSENGER_NORMALIZE_PROFILE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER,
  name: 'messenger-normalize-profile-on-person-updated',
  description:
    'Rewrites an edited Messenger profile as a facebook.com link, so the person is matched to their Messenger messages.',
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: PERSON.universalIdentifier,
    action: 'updated',
    watchedFieldUniversalIdentifiers: [
      PERSON_MESSENGER_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
    ],
    batchMode: true,
  },
  handler: normalizePersonMessengerProfiles,
});
