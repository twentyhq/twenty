import { defineLogicFunction } from 'twenty-sdk/define';

import { GOOGLE_CHAT_CREATE_CONNECT_CODE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_CONNECT_CODE_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-connect-code-route-path';
import { type GoogleChatConnectCodeResult } from 'src/logic-functions/types/google-chat-connect-code-result.type';
import { createGoogleChatConnectCode } from 'src/logic-functions/utils/create-google-chat-connect-code';
import { currentUserHasRolesPermission } from 'src/logic-functions/utils/current-user-has-roles-permission';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';

export const googleChatCreateConnectCodeHandler =
  async (): Promise<GoogleChatConnectCodeResult> => {
    if (!(await currentUserHasRolesPermission())) {
      return {
        success: false,
        error:
          'Only members with the roles permission can connect a Google Workspace organization.',
      };
    }

    try {
      return { success: true, ...(await createGoogleChatConnectCode()) };
    } catch (error) {
      return { success: false, error: toErrorMessage(error) };
    }
  };

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_CREATE_CONNECT_CODE_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-create-connect-code',
  description:
    'Creates a single-use code, valid for 15 minutes, that connects a Google Workspace organization to this workspace once someone in that organization sends it to the app in a direct message. It replaces any earlier code. Restricted to members with the roles permission.',
  timeoutSeconds: 15,
  httpRouteTriggerSettings: {
    path: GOOGLE_CHAT_CONNECT_CODE_ROUTE_PATH,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
  handler: googleChatCreateConnectCodeHandler,
});
