import { defineUninstallLogicFunction } from 'twenty-sdk/define';

import { ALLO_UNINSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloUninstallHandler } from 'src/logic-functions/handlers/allo-uninstall-handler';

export default defineUninstallLogicFunction({
  universalIdentifier: ALLO_UNINSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-uninstall',
  description:
    'Deletes the Allo webhook of every remaining Allo connection when the app is uninstalled.',
  timeoutSeconds: 60,
  handler: alloUninstallHandler,
});
