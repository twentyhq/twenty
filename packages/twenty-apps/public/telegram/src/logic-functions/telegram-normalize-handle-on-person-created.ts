import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { TELEGRAM_NORMALIZE_HANDLE_ON_PERSON_CREATED_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { normalizePersonTelegramHandles } from 'src/logic-functions/utils/normalize-person-telegram-handles.util';

const PERSON = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person;

export default defineLogicFunction({
  universalIdentifier:
    TELEGRAM_NORMALIZE_HANDLE_ON_PERSON_CREATED_UNIVERSAL_IDENTIFIER,
  name: 'telegram-normalize-handle-on-person-created',
  description:
    'Rewrites the Telegram handle of a new person as a bare lowercase username, so their earlier Telegram messages are matched to them.',
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: PERSON.universalIdentifier,
    action: 'created',
    batchMode: true,
  },
  handler: normalizePersonTelegramHandles,
});
