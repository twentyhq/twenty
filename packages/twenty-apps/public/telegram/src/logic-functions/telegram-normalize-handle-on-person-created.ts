import { defineLogicFunction } from 'twenty-sdk/define';

import { TELEGRAM_NORMALIZE_HANDLE_ON_PERSON_CREATED_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { normalizePersonTelegramHandles } from 'src/logic-functions/utils/normalize-person-telegram-handles.util';

export default defineLogicFunction({
  universalIdentifier:
    TELEGRAM_NORMALIZE_HANDLE_ON_PERSON_CREATED_UNIVERSAL_IDENTIFIER,
  name: 'telegram-normalize-handle-on-person-created',
  description:
    'Rewrites the Telegram handle of a new person as a bare lowercase username, so their earlier Telegram messages are matched to them.',
  databaseEventTriggerSettings: {
    eventName: 'person.created',
    batchMode: true,
  },
  handler: normalizePersonTelegramHandles,
});
