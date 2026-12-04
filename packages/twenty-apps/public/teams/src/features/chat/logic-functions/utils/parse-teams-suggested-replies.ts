import { isNonEmptyString } from '@sniptt/guards';

import { TEAMS_SUGGESTED_ACTIONS_MAX_COUNT } from 'src/features/chat/logic-functions/constants/teams-suggested-actions-max-count';

export const parseTeamsSuggestedReplies = (
  suggestedRepliesText: string | undefined,
): string[] =>
  (suggestedRepliesText ?? '')
    .split(/\r?\n/)
    .map((reply) => reply.trim())
    .filter(isNonEmptyString)
    .slice(0, TEAMS_SUGGESTED_ACTIONS_MAX_COUNT);
