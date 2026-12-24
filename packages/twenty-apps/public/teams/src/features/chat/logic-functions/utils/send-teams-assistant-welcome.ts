import { TEAMS_ASSISTANT_WELCOME_CARD } from 'src/features/chat/logic-functions/constants/teams-assistant-welcome-card';
import { TEAMS_ASSISTANT_WELCOME_TTL_MS } from 'src/features/chat/logic-functions/constants/teams-assistant-welcome-ttl-ms';
import { type TeamsActivitiesDispatchPayload } from 'src/features/chat/logic-functions/types/teams-activities-dispatch-payload.type';
import { buildTeamsAssistantHelpSuggestedActions } from 'src/features/chat/logic-functions/utils/build-teams-assistant-help-suggested-actions';
import { getTeamsConversationType } from 'src/features/chat/logic-functions/utils/get-teams-conversation-type';
import { sendTeamsAssistantNotice } from 'src/features/chat/logic-functions/utils/send-teams-assistant-notice';

export const sendTeamsAssistantWelcome = (
  payload: TeamsActivitiesDispatchPayload,
): Promise<boolean> =>
  sendTeamsAssistantNotice({
    payload,
    kind: 'welcome',
    attachments: [TEAMS_ASSISTANT_WELCOME_CARD],
    ttlMs: TEAMS_ASSISTANT_WELCOME_TTL_MS,
    suggestedActions: buildTeamsAssistantHelpSuggestedActions(
      getTeamsConversationType(payload.activity),
    ),
  });
