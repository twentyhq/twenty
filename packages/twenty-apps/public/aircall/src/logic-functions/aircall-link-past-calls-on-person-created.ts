import { defineLogicFunction } from 'twenty-sdk/define';

import { AIRCALL_LINK_PAST_CALLS_ON_PERSON_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { aircallLinkPastCallsHandler } from 'src/logic-functions/handlers/aircall-link-past-calls-handler';

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_LINK_PAST_CALLS_ON_PERSON_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-link-past-calls-on-person-created',
  description:
    "Finds the person's earlier Aircall calls when they are added with a phone number.",
  databaseEventTriggerSettings: {
    eventName: 'person.created',
    batchMode: true,
  },
  handler: aircallLinkPastCallsHandler,
});
