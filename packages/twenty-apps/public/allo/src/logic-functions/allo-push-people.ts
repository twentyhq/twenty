import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_PUSH_PEOPLE_TIMEOUT_SECONDS } from 'src/constants/allo-push-people.constant';
import { ALLO_PUSH_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloPushPeopleJobHandler } from 'src/logic-functions/handlers/allo-push-people-job-handler';

export default defineLogicFunction({
  universalIdentifier: ALLO_PUSH_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-push-people',
  description:
    'Saves people with a phone number as Allo contacts, retrying when Allo is busy.',
  timeoutSeconds: ALLO_PUSH_PEOPLE_TIMEOUT_SECONDS,
  handler: alloPushPeopleJobHandler,
});
