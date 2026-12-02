import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { findTeamsMemberConversationReference } from 'src/features/chat/logic-functions/data/find-teams-member-conversation-reference';
import { type TeamsConversationReference } from 'src/features/chat/logic-functions/types/teams-conversation-reference.type';
import { type TeamsPostMessageInput } from 'src/features/chat/logic-functions/types/teams-post-message-input.type';
import { type TeamsPostMessageResult } from 'src/features/chat/logic-functions/types/teams-post-message-result.type';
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

  let reference: TeamsConversationReference | undefined;

  try {
    reference = await findTeamsMemberConversationReference({
      client,
      workspaceMemberId,
    });
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }

  if (!reference) {
    return {
      success: false,
      error: `No Teams conversation is on file for workspace member ${workspaceMemberId}. The bot can only message a member who has already messaged it in Teams.`,
    };
  }

  try {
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
