import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';

import { GOOGLE_CHAT_DISCONNECT_DOMAIN_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_DISCONNECT_DOMAIN_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-disconnect-domain-route-path';
import { type GoogleChatUserLinkActionResult } from 'src/logic-functions/types/google-chat-user-link-action-result.type';
import { currentUserHasRolesPermission } from 'src/logic-functions/utils/current-user-has-roles-permission';
import { disconnectGoogleChatDomain } from 'src/logic-functions/utils/disconnect-google-chat-domain';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';

export const googleChatDisconnectDomainHandler = async (
  payload: Pick<RoutePayload<{ domainId?: unknown }>, 'body'>,
): Promise<GoogleChatUserLinkActionResult> => {
  const domainId = payload.body?.domainId;

  if (!isNonEmptyString(domainId)) {
    return {
      success: false,
      message: 'Missing required fields',
      error: 'domainId is required.',
    };
  }

  if (!(await currentUserHasRolesPermission())) {
    return {
      success: false,
      message: 'Not allowed',
      error:
        'Only members with the roles permission can disconnect a Google Workspace organization.',
    };
  }

  try {
    await disconnectGoogleChatDomain(domainId);
  } catch (error) {
    return {
      success: false,
      message: 'Could not disconnect the organization',
      error: toErrorMessage(error),
    };
  }

  return { success: true, message: 'Disconnected the organization.' };
};

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_DISCONNECT_DOMAIN_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-disconnect-domain',
  description:
    'Disconnects a Google Workspace organization from this workspace and releases it so another workspace can connect it. Restricted to members with the roles permission.',
  timeoutSeconds: 15,
  httpRouteTriggerSettings: {
    path: GOOGLE_CHAT_DISCONNECT_DOMAIN_ROUTE_PATH,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
  handler: googleChatDisconnectDomainHandler,
});
