import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import {
  INSTAGRAM_NORMALIZE_PROFILE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER,
  PERSON_INSTAGRAM_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { normalizePersonInstagramProfiles } from 'src/logic-functions/utils/normalize-person-instagram-profiles.util';

const PERSON = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person;

export default defineLogicFunction({
  universalIdentifier:
    INSTAGRAM_NORMALIZE_PROFILE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER,
  name: 'instagram-normalize-profile-on-person-updated',
  description:
    'Rewrites an edited Instagram profile as an instagram.com link, so the person is matched to their Instagram messages.',
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: PERSON.universalIdentifier,
    action: 'updated',
    watchedFieldUniversalIdentifiers: [
      PERSON_INSTAGRAM_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
    ],
    batchMode: true,
  },
  handler: normalizePersonInstagramProfiles,
});
