import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloSyncPeopleHandler } from 'src/logic-functions/handlers/allo-sync-people-handler';

export default defineLogicFunction({
  universalIdentifier: ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-sync-people',
  description:
    'Queues one page of the people already in Twenty with a phone number to be saved as Allo contacts, then queues the next page.',
  timeoutSeconds: 60,
  handler: alloSyncPeopleHandler,
});
