import { TEAMS_ASSISTANT_SUGGESTED_PROMPTS } from 'src/features/chat/logic-functions/constants/teams-assistant-suggested-prompts';
import { TEAMS_PERSONAL_CONVERSATION_TYPE } from 'src/features/chat/logic-functions/constants/teams-personal-conversation-type';
import { type TeamsSuggestedActions } from 'src/features/chat/logic-functions/types/teams-suggested-actions.type';
import { buildTeamsImBackSuggestedActions } from 'src/features/chat/logic-functions/utils/build-teams-im-back-suggested-actions';

export const buildTeamsAssistantHelpSuggestedActions = (
  conversationType: string,
): TeamsSuggestedActions | undefined => {
  if (conversationType !== TEAMS_PERSONAL_CONVERSATION_TYPE) {
    return undefined;
  }

  return buildTeamsImBackSuggestedActions(TEAMS_ASSISTANT_SUGGESTED_PROMPTS);
};
