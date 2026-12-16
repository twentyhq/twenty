import { type TeamsActivity } from 'src/features/chat/logic-functions/types/teams-activity.type';
import { type TeamsSuggestedActions } from 'src/features/chat/logic-functions/types/teams-suggested-actions.type';
import { buildTeamsMessageActivity } from 'src/features/chat/logic-functions/utils/build-teams-message-activity';
import { getTeamsConnectorAccessTokenOrThrow } from 'src/features/chat/logic-functions/utils/get-teams-connector-access-token-or-throw';
import { sendTeamsActivity } from 'src/features/chat/logic-functions/utils/send-teams-activity';

export const sendTeamsMessage = async ({
  serviceUrl,
  conversationId,
  text,
  textFormat,
  suggestedActions,
}: {
  serviceUrl: string;
  conversationId: string;
  text: string;
  textFormat?: TeamsActivity['textFormat'];
  suggestedActions?: TeamsSuggestedActions;
}): Promise<{ id: string }> =>
  sendTeamsActivity({
    serviceUrl,
    conversationId,
    accessToken: await getTeamsConnectorAccessTokenOrThrow(),
    activity: buildTeamsMessageActivity({ text, textFormat, suggestedActions }),
  });
