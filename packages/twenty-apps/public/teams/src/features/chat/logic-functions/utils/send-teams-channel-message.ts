import { type TeamsActivity } from 'src/features/chat/logic-functions/types/teams-activity.type';
import { buildTeamsMessageActivity } from 'src/features/chat/logic-functions/utils/build-teams-message-activity';
import { createTeamsConversation } from 'src/features/chat/logic-functions/utils/create-teams-conversation';
import { getTeamsConnectorAccessTokenOrThrow } from 'src/features/chat/logic-functions/utils/get-teams-connector-access-token-or-throw';

export const sendTeamsChannelMessage = async ({
  serviceUrl,
  tenantId,
  channelId,
  text,
  textFormat,
}: {
  serviceUrl: string;
  tenantId: string;
  channelId: string;
  text: string;
  textFormat?: TeamsActivity['textFormat'];
}): Promise<{ id: string; activityId?: string }> =>
  createTeamsConversation({
    serviceUrl,
    accessToken: await getTeamsConnectorAccessTokenOrThrow(),
    conversationParameters: {
      isGroup: true,
      tenantId,
      channelData: { channel: { id: channelId }, tenant: { id: tenantId } },
      activity: buildTeamsMessageActivity({ text, textFormat }),
    },
  });
