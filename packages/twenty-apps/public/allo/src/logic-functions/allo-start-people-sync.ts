import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_START_PEOPLE_SYNC_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloStartPeopleSyncHandler } from 'src/logic-functions/handlers/allo-start-people-sync-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_START_PEOPLE_SYNC_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-start-people-sync',
  description:
    'Logs when Contact sync to Allo is turned on or off, and starts saving the people already in Twenty as Allo contacts once it is on.',
  timeoutSeconds: 60,
  handler: alloStartPeopleSyncHandler,
});
