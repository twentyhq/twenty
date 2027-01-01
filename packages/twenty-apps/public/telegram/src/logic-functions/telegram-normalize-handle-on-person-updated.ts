import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import {
  TELEGRAM_NORMALIZE_HANDLE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER,
  TELEGRAM_PERSON_TELEGRAM_HANDLE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { normalizePersonTelegramHandles } from 'src/logic-functions/utils/normalize-person-telegram-handles.util';

const PERSON = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person;

export default defineLogicFunction({
  universalIdentifier:
    TELEGRAM_NORMALIZE_HANDLE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER,
  name: 'telegram-normalize-handle-on-person-updated',
  description:
    'Rewrites an edited Telegram handle as a bare lowercase username, so the person is matched to their Telegram messages.',
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: PERSON.universalIdentifier,
    action: 'updated',
    watchedFieldUniversalIdentifiers: [
      TELEGRAM_PERSON_TELEGRAM_HANDLE_FIELD_UNIVERSAL_IDENTIFIER,
    ],
    batchMode: true,
  },
  handler: normalizePersonTelegramHandles,
});
