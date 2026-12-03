import { type TeamsConversationParameters } from 'src/features/chat/logic-functions/types/teams-conversation-parameters.type';
import { requestTeamsConnectorJson } from 'src/features/chat/logic-functions/utils/request-teams-connector-json';

export const createTeamsConversation = async ({
  serviceUrl,
  accessToken,
  conversationParameters,
}: {
  serviceUrl: string;
  accessToken: string;
  conversationParameters: TeamsConversationParameters;
}): Promise<{ id: string; activityId?: string }> =>
  requestTeamsConnectorJson<{ id: string; activityId?: string }>({
    serviceUrl,
    path: '/v3/conversations',
    method: 'POST',
    accessToken,
    body: conversationParameters,
  });
