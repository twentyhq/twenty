import { type TeamsActivity } from 'src/features/chat/logic-functions/types/teams-activity.type';
import { buildTeamsMessageActivity } from 'src/features/chat/logic-functions/utils/build-teams-message-activity';
import { getTeamsConnectorAccessTokenOrThrow } from 'src/features/chat/logic-functions/utils/get-teams-connector-access-token-or-throw';
import { requestTeamsConnectorJson } from 'src/features/chat/logic-functions/utils/request-teams-connector-json';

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
  requestTeamsConnectorJson<{ id: string; activityId?: string }>({
    serviceUrl,
    path: '/v3/conversations',
    method: 'POST',
    accessToken: await getTeamsConnectorAccessTokenOrThrow(),
    body: {
      isGroup: true,
      tenantId,
      channelData: { channel: { id: channelId }, tenant: { id: tenantId } },
      activity: buildTeamsMessageActivity({ text, textFormat }),
    },
  });
