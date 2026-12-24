import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { ALLO_PUSH_PEOPLE_ON_PERSON_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloPushPeopleHandler } from 'src/logic-functions/handlers/allo-push-people-handler';

const PERSON = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person;

export default defineLogicFunction({
  universalIdentifier:
    ALLO_PUSH_PEOPLE_ON_PERSON_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-push-people-on-person-updated',
  description:
    "Updates a person's Allo contact when their name, job title, phones, emails or company change.",
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: PERSON.universalIdentifier,
    action: 'updated',
    watchedFieldUniversalIdentifiers: [
      PERSON.fields.name.universalIdentifier,
      PERSON.fields.jobTitle.universalIdentifier,
      PERSON.fields.phones.universalIdentifier,
      PERSON.fields.emails.universalIdentifier,
      PERSON.fields.company.universalIdentifier,
    ],
    batchMode: true,
  },
  handler: alloPushPeopleHandler,
});
