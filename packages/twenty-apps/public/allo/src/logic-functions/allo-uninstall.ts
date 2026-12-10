import { defineUninstallLogicFunction } from 'twenty-sdk/define';
import { kv, listConnections } from 'twenty-sdk/logic-function';

import { ALLO_UNINSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloUninstallHandler } from 'src/logic-functions/handlers/allo-uninstall-handler';
import { createAlloApiClient } from 'src/logic-functions/utils/create-allo-api-client.util';

export default defineUninstallLogicFunction({
  universalIdentifier: ALLO_UNINSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-uninstall',
  description:
    'Deletes the Allo webhook of every remaining Allo connection when the app is uninstalled.',
  timeoutSeconds: 60,
  handler: () =>
    alloUninstallHandler({
      listConnections: () => listConnections(),
      createAlloApiClient: (apiKey) => createAlloApiClient({ apiKey }),
      keyValueStore: kv,
    }),
});
