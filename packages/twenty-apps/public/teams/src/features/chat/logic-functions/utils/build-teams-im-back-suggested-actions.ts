import { type TeamsSuggestedActions } from 'src/features/chat/logic-functions/types/teams-suggested-actions.type';

export const buildTeamsImBackSuggestedActions = (
  prompts: string[],
): TeamsSuggestedActions => ({
  actions: prompts.map((prompt) => ({
    type: 'imBack',
    title: prompt,
    value: prompt,
  })),
});
