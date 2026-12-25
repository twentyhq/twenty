import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { ALLO_LINK_PAST_CALLS_ON_PERSON_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloLinkPastCallsHandler } from 'src/logic-functions/handlers/allo-link-past-calls-handler';

const PERSON = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person;

export default defineLogicFunction({
  universalIdentifier:
    ALLO_LINK_PAST_CALLS_ON_PERSON_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-link-past-calls-on-person-created',
  description:
    "Files the person's earlier Allo calls on them when they are added with a phone number.",
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: PERSON.universalIdentifier,
    action: 'created',
    batchMode: true,
  },
  handler: alloLinkPastCallsHandler,
});
