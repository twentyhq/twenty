import { isNonEmptyString } from '@sniptt/guards';

import { type TeamsPostMessageInput } from 'src/features/chat/logic-functions/types/teams-post-message-input.type';

export const collectTeamsSuggestedReplies = ({
  suggestedReply1,
  suggestedReply2,
  suggestedReply3,
}: Pick<
  TeamsPostMessageInput,
  'suggestedReply1' | 'suggestedReply2' | 'suggestedReply3'
>): string[] =>
  [suggestedReply1, suggestedReply2, suggestedReply3]
    .map((suggestedReply) => suggestedReply?.trim())
    .filter(isNonEmptyString);
