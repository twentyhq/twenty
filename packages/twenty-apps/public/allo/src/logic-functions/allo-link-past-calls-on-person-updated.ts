import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_LINK_PAST_CALLS_TIMEOUT_SECONDS } from 'src/constants/allo-link-past-calls-timeout-seconds.constant';
import { ALLO_LINK_PAST_CALLS_ON_PERSON_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloLinkPastCallsHandler } from 'src/logic-functions/handlers/allo-link-past-calls-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_LINK_PAST_CALLS_ON_PERSON_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-link-past-calls-on-person-updated',
  description:
    'Files earlier Allo calls on a person when a phone number is added to them.',
  timeoutSeconds: ALLO_LINK_PAST_CALLS_TIMEOUT_SECONDS,
  databaseEventTriggerSettings: {
    eventName: 'person.updated',
    updatedFields: ['phones'],
    batchMode: true,
  },
  handler: alloLinkPastCallsHandler,
});
