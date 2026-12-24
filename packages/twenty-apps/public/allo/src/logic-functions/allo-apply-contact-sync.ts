import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_APPLY_CONTACT_SYNC_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloApplyContactSyncHandler } from 'src/logic-functions/handlers/allo-apply-contact-sync-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_APPLY_CONTACT_SYNC_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-apply-contact-sync',
  description:
    'Logs when Contact sync to Allo is turned on or off, and starts saving the people already in Twenty as Allo contacts once it is on.',
  timeoutSeconds: 60,
  handler: alloApplyContactSyncHandler,
});
