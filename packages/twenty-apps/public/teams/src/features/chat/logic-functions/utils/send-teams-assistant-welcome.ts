import { isNonEmptyString } from '@sniptt/guards';

import { TEAMS_ASSISTANT_WELCOME_TTL_MS } from 'src/features/chat/logic-functions/constants/teams-assistant-welcome-ttl-ms';
import { type TeamsActivitiesDispatchPayload } from 'src/features/chat/logic-functions/types/teams-activities-dispatch-payload.type';
import { type TeamsChannelAccount } from 'src/features/chat/logic-functions/types/teams-channel-account.type';
import { buildTeamsAssistantHelpSuggestedActions } from 'src/features/chat/logic-functions/utils/build-teams-assistant-help-suggested-actions';
import { buildTeamsAssistantWelcomeCard } from 'src/features/chat/logic-functions/utils/build-teams-assistant-welcome-card';
import { getTeamsConnectorAccessTokenOrThrow } from 'src/features/chat/logic-functions/utils/get-teams-connector-access-token-or-throw';
import { getTeamsConversationMember } from 'src/features/chat/logic-functions/utils/get-teams-conversation-member';
import { getTeamsConversationType } from 'src/features/chat/logic-functions/utils/get-teams-conversation-type';
import { sendTeamsAssistantNotice } from 'src/features/chat/logic-functions/utils/send-teams-assistant-notice';

const resolveInstaller = async (
  payload: Pick<TeamsActivitiesDispatchPayload, 'activity' | 'serviceUrl'>,
): Promise<TeamsChannelAccount | undefined> => {
  const installer = payload.activity.from;
  const conversationId = payload.activity.conversation?.id;

  if (
    !isNonEmptyString(installer?.id) ||
    isNonEmptyString(installer.name) ||
    !isNonEmptyString(conversationId)
  ) {
    return installer;
  }

  try {
    const member = await getTeamsConversationMember({
      serviceUrl: payload.serviceUrl,
      conversationId,
      memberId: installer.id,
      accessToken: await getTeamsConnectorAccessTokenOrThrow(),
    });

    return { ...installer, name: member.name };
  } catch (error) {
    console.warn('[teams] could not read the name of the installer', error);

    return installer;
  }
};

export const sendTeamsAssistantWelcome = async (
  payload: TeamsActivitiesDispatchPayload,
): Promise<boolean> =>
  sendTeamsAssistantNotice({
    payload,
    kind: 'welcome',
    attachments: [
      buildTeamsAssistantWelcomeCard(await resolveInstaller(payload)),
    ],
    ttlMs: TEAMS_ASSISTANT_WELCOME_TTL_MS,
    suggestedActions: buildTeamsAssistantHelpSuggestedActions(
      getTeamsConversationType(payload.activity),
    ),
  });
