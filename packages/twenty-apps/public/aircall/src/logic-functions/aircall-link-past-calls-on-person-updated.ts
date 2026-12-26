import { defineLogicFunction } from 'twenty-sdk/define';

import { AIRCALL_LINK_PAST_CALLS_ON_PERSON_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { aircallLinkPastCallsHandler } from 'src/logic-functions/handlers/aircall-link-past-calls-handler';

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_LINK_PAST_CALLS_ON_PERSON_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-link-past-calls-on-person-updated',
  description:
    'Finds earlier Aircall calls when a phone number is saved on a person.',
  databaseEventTriggerSettings: {
    eventName: 'person.updated',
    updatedFields: ['phones'],
    batchMode: true,
  },
  handler: aircallLinkPastCallsHandler,
});
