import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { findTeamsMemberConversationReference } from 'src/features/chat/logic-functions/data/find-teams-member-conversation-reference';
import { type TeamsPostMessageInput } from 'src/features/chat/logic-functions/types/teams-post-message-input.type';
import { type TeamsPostMessageResult } from 'src/features/chat/logic-functions/types/teams-post-message-result.type';
import { fetchCurrentWorkspaceIdOrThrow } from 'src/features/chat/logic-functions/utils/fetch-current-workspace-id-or-throw';
import { isTeamsChatEnabled } from 'src/features/chat/logic-functions/utils/is-teams-chat-enabled';
import { sendTeamsMessage } from 'src/features/chat/logic-functions/utils/send-teams-message';
import { toErrorMessage } from 'src/utils/to-error-message';

export const teamsPostMessageHandler = async (
  parameters: TeamsPostMessageInput,
): Promise<TeamsPostMessageResult> => {
  if (!isTeamsChatEnabled()) {
    return {
      success: false,
      error: 'Enable chat in the Teams app settings before sending messages.',
    };
  }

  const workspaceMemberId = isNonEmptyString(parameters.workspaceMemberId)
    ? parameters.workspaceMemberId.trim()
    : '';
  const messageText = isNonEmptyString(parameters.messageText)
    ? parameters.messageText
    : '';

  if (!isNonEmptyString(workspaceMemberId) || !isNonEmptyString(messageText)) {
    return {
      success: false,
      error: 'workspaceMemberId and messageText are required.',
    };
  }

  const textFormat =
    parameters.messageFormat === 'plain' ? 'plain' : 'extendedmarkdown';

  const client = new CoreApiClient({ runAs: 'application' });

  try {
    const reference = await findTeamsMemberConversationReference({
      client,
      workspaceMemberId,
      workspaceId: await fetchCurrentWorkspaceIdOrThrow(),
    });

    if (!isDefined(reference)) {
      return {
        success: false,
        error: `No Teams chat can reach workspace member ${workspaceMemberId}. The member must have messaged the Twenty bot in Teams, from a tenant still connected to this workspace.`,
      };
    }

    const { id } = await sendTeamsMessage({
      serviceUrl: reference.serviceUrl,
      conversationId: reference.conversationId,
      text: messageText,
      textFormat,
    });

    if (!isNonEmptyString(id)) {
      return {
        success: false,
        error: 'Teams accepted the message but returned no message id.',
      };
    }

    return { success: true, messageId: id };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};
