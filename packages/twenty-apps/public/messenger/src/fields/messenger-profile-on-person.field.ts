import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { PERSON_MESSENGER_PROFILE_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: PERSON_MESSENGER_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.LINKS,
  name: 'messengerProfile',
  label: 'Messenger',
  description:
    'Facebook profile of this person. Messenger conversations are matched to People on it.',
  icon: 'IconBrandMessenger',
  isNullable: true,
});
