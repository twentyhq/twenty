import { defineLogicFunction } from 'twenty-sdk/define';

import { TELEGRAM_NORMALIZE_HANDLE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { normalizePersonTelegramHandles } from 'src/logic-functions/utils/normalize-person-telegram-handles.util';

export default defineLogicFunction({
  universalIdentifier:
    TELEGRAM_NORMALIZE_HANDLE_ON_PERSON_UPDATED_UNIVERSAL_IDENTIFIER,
  name: 'telegram-normalize-handle-on-person-updated',
  description:
    'Rewrites an edited Telegram handle as a bare lowercase username, so the person is matched to their Telegram messages.',
  databaseEventTriggerSettings: {
    eventName: 'person.updated',
    updatedFields: ['telegramHandle'],
    batchMode: true,
  },
  handler: normalizePersonTelegramHandles,
});
