import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { findTeamsMemberConversationReference } from 'src/features/chat/logic-functions/data/find-teams-member-conversation-reference';
import { findTeamsWorkspaceServiceUrl } from 'src/features/chat/logic-functions/data/find-teams-workspace-service-url';
import { type TeamsConversationReference } from 'src/features/chat/logic-functions/types/teams-conversation-reference.type';
import { type TeamsPostMessageInput } from 'src/features/chat/logic-functions/types/teams-post-message-input.type';
import { type TeamsPostMessageResult } from 'src/features/chat/logic-functions/types/teams-post-message-result.type';
import { isTeamsChatEnabled } from 'src/features/chat/logic-functions/utils/is-teams-chat-enabled';
import { sendTeamsMessage } from 'src/features/chat/logic-functions/utils/send-teams-message';
import { toErrorMessage } from 'src/utils/to-error-message';

const resolveReference = async ({
  client,
  workspaceId,
  workspaceMemberId,
  conversationId,
}: {
  client: CoreApiClient;
  workspaceId: string;
  workspaceMemberId: string | undefined;
  conversationId: string | undefined;
}): Promise<TeamsConversationReference | undefined> => {
  if (isNonEmptyString(workspaceMemberId)) {
    return findTeamsMemberConversationReference({
      client,
      workspaceMemberId,
      workspaceId,
    });
  }

  const serviceUrl = await findTeamsWorkspaceServiceUrl({
    client,
    workspaceId,
  });

  if (!isNonEmptyString(serviceUrl) || !isNonEmptyString(conversationId)) {
    return undefined;
  }

  return { serviceUrl, conversationId };
};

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
  const conversationId = parameters.conversationId?.trim();
  const { messageText } = parameters;

  if (!isNonEmptyString(messageText)) {
    return { success: false, error: 'messageText is required.' };
  }

  const hasMember = isNonEmptyString(workspaceMemberId);
  const hasConversation = isNonEmptyString(conversationId);

  if (hasMember === hasConversation) {
    return {
      success: false,
      error: 'Provide exactly one of workspaceMemberId or conversationId.',
    };
  }

  const textFormat =
    parameters.messageFormat === 'plain' ? 'plain' : 'extendedmarkdown';

  const client = new CoreApiClient({ runAs: 'application' });

  try {
    const reference = await resolveReference({
      client,
      workspaceId: context.workspaceId,
      workspaceMemberId,
      conversationId,
    });

    if (!isDefined(reference)) {
      return {
        success: false,
        error: hasMember
          ? `No Teams chat can reach workspace member ${workspaceMemberId}. The member must have messaged the Twenty bot in Teams, from a tenant still connected to this workspace.`
          : 'No Teams service URL is known for this workspace yet. A member must have messaged the Twenty bot at least once before posting to a conversation directly.',
      };
    }

    const { id } = await sendTeamsMessage({
      serviceUrl: reference.serviceUrl,
      conversationId: reference.conversationId,
      text: messageText,
      textFormat,
    });

    return { success: true, messageId: id };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};
