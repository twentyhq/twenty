import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_PUSH_PEOPLE_ON_PERSON_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloPushPeopleHandler } from 'src/logic-functions/handlers/allo-push-people-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_PUSH_PEOPLE_ON_PERSON_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-push-people-on-person-updated',
  description:
    "Updates a person's Allo contact when their name, job title, phones, emails or company change.",
  databaseEventTriggerSettings: {
    eventName: 'person.updated',
    updatedFields: ['name', 'jobTitle', 'phones', 'emails', 'companyId'],
    batchMode: true,
  },
  handler: alloPushPeopleHandler,
});
