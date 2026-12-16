import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_LINK_PAST_CALLS_RETRY_LIMIT } from 'src/constants/allo-link-past-calls-retry-limit.constant';
import { ALLO_LINK_PAST_CALLS_TIMEOUT_SECONDS } from 'src/constants/allo-link-past-calls-timeout-seconds.constant';
import { ALLO_LINK_PAST_CALLS_ON_PERSON_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloLinkPastCallsHandler } from 'src/logic-functions/handlers/allo-link-past-calls-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_LINK_PAST_CALLS_ON_PERSON_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-link-past-calls-on-person-created',
  description:
    "Files the person's earlier Allo calls on them when they are added with a phone number.",
  timeoutSeconds: ALLO_LINK_PAST_CALLS_TIMEOUT_SECONDS,
  retryLimit: ALLO_LINK_PAST_CALLS_RETRY_LIMIT,
  databaseEventTriggerSettings: {
    eventName: 'person.created',
    batchMode: true,
  },
  handler: alloLinkPastCallsHandler,
});
