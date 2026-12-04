import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { findTeamsMemberConversationReference } from 'src/features/chat/logic-functions/data/find-teams-member-conversation-reference';
import { type TeamsPostMessageInput } from 'src/features/chat/logic-functions/types/teams-post-message-input.type';
import { type TeamsPostMessageResult } from 'src/features/chat/logic-functions/types/teams-post-message-result.type';
import { buildTeamsImBackSuggestedActions } from 'src/features/chat/logic-functions/utils/build-teams-im-back-suggested-actions';
import { isTeamsChatEnabled } from 'src/features/chat/logic-functions/utils/is-teams-chat-enabled';
import { parseTeamsSuggestedReplies } from 'src/features/chat/logic-functions/utils/parse-teams-suggested-replies';
import { sendTeamsMessage } from 'src/features/chat/logic-functions/utils/send-teams-message';
import { toErrorMessage } from 'src/utils/to-error-message';

export const teamsPostMessageHandler = async (
  parameters: TeamsPostMessageInput,
  context: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<TeamsPostMessageResult> => {
  if (!isTeamsChatEnabled()) {
    return {
      success: false,
      error: 'Enable chat in the Teams app settings before sending messages.',
    };
  }

  const workspaceMemberId = parameters.workspaceMemberId?.trim();
  const { messageText } = parameters;

  if (!isNonEmptyString(workspaceMemberId) || !isNonEmptyString(messageText)) {
    return {
      success: false,
      error: 'workspaceMemberId and messageText are required.',
    };
  }

  const textFormat =
    parameters.messageFormat === 'plain' ? 'plain' : 'extendedmarkdown';
  const suggestedReplies = parseTeamsSuggestedReplies(
    parameters.suggestedReplies,
  );

  const client = new CoreApiClient({ runAs: 'application' });

  try {
    const reference = await findTeamsMemberConversationReference({
      client,
      workspaceMemberId,
      workspaceId: context.workspaceId,
    });

    if (!isDefined(reference)) {
      return {
        success: false,
        error: `No Teams chat can reach workspace member ${workspaceMemberId}. The member must have added the Twenty bot to their personal Teams chat or messaged it there, from a tenant still connected to this workspace.`,
      };
    }

    const { id } = await sendTeamsMessage({
      serviceUrl: reference.serviceUrl,
      conversationId: reference.conversationId,
      text: messageText,
      textFormat,
      suggestedActions: isNonEmptyArray(suggestedReplies)
        ? buildTeamsImBackSuggestedActions(suggestedReplies)
        : undefined,
    });

    return { success: true, messageId: id };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};
