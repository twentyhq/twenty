import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { GOOGLE_CHAT_REMOVE_USER_LINK_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_USER_LINKS_REMOVE_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-user-links-route-path';
import { destroyGoogleChatUserLink } from 'src/logic-functions/data/destroy-google-chat-user-link';
import { findGoogleChatUserLinks } from 'src/logic-functions/data/find-google-chat-user-links';
import { type GoogleChatUserLinkActionResult } from 'src/logic-functions/types/google-chat-user-link-action-result.type';
import { currentUserHasRolesPermission } from 'src/logic-functions/utils/current-user-has-roles-permission';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';

export const googleChatRemoveUserLinkHandler = async (
  payload: Pick<RoutePayload<{ id?: unknown }>, 'body'>,
  {
    workspaceMemberId,
  }: Pick<LogicFunctionExecutionContext, 'workspaceMemberId'>,
): Promise<GoogleChatUserLinkActionResult> => {
  const id = payload.body?.id;

  if (!isNonEmptyString(id) && !isNonEmptyString(workspaceMemberId)) {
    return {
      success: false,
      message: 'Missing required fields',
      error: 'id is required when no workspace member is calling.',
    };
  }

  try {
    const client = new CoreApiClient({ runAs: 'application' });
    const links = await findGoogleChatUserLinks({
      client,
      filter: isNonEmptyString(id)
        ? { id }
        : { workspaceMemberId: workspaceMemberId ?? undefined },
    });

    if (!isNonEmptyArray(links)) {
      return { success: true, message: 'No Google Chat account was linked.' };
    }

    const isRemovingOnlyOwnLinks =
      isNonEmptyString(workspaceMemberId) &&
      links.every((link) => link.workspaceMemberId === workspaceMemberId);

    if (!isRemovingOnlyOwnLinks && !(await currentUserHasRolesPermission())) {
      return {
        success: false,
        message: 'Not allowed',
        error:
          'Only members with the roles permission can unlink the Google Chat account of another member.',
      };
    }

    for (const link of links) {
      await destroyGoogleChatUserLink({ client, id: link.id });
    }
  } catch (error) {
    return {
      success: false,
      message: 'Could not unlink the Google Chat account',
      error: toErrorMessage(error),
    };
  }

  return { success: true, message: 'Unlinked the Google Chat account.' };
};

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_REMOVE_USER_LINK_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-remove-user-link',
  description:
    'Removes the link between a Google Chat account and a workspace member. Without an id it removes the links of the calling member. Removing the link of another member is restricted to members with the roles permission. An account whose email still matches a member is linked again on its next message.',
  timeoutSeconds: 30,
  httpRouteTriggerSettings: {
    path: GOOGLE_CHAT_USER_LINKS_REMOVE_ROUTE_PATH,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
  handler: googleChatRemoveUserLinkHandler,
});
