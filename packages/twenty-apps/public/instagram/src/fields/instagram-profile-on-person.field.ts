import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { PERSON_INSTAGRAM_PROFILE_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: PERSON_INSTAGRAM_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.LINKS,
  name: 'instagramProfile',
  label: 'Instagram',
  description:
    'Instagram profile of this person. Instagram conversations are matched to People on it.',
  icon: 'IconBrandInstagram',
  isNullable: true,
});
