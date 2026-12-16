import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { TELEGRAM_PERSON_TELEGRAM_HANDLE_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier:
    TELEGRAM_PERSON_TELEGRAM_HANDLE_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.TEXT,
  name: 'telegramHandle',
  label: 'Telegram',
  description:
    'Telegram username, without the @, or the numeric Telegram user id when the person has no username. Telegram messages link to the person on it.',
  icon: 'IconBrandTelegram',
  isNullable: true,
});
