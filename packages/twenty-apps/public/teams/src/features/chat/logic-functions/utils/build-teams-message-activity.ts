import { type TeamsActivity } from 'src/features/chat/logic-functions/types/teams-activity.type';

// Without extendedmarkdown Teams drops fenced code blocks, tables and task lists.
export const buildTeamsMessageActivity = ({
  textFormat = 'extendedmarkdown',
  ...content
}: Pick<
  TeamsActivity,
  'text' | 'attachments' | 'entities' | 'suggestedActions' | 'textFormat'
>): TeamsActivity => ({
  type: 'message',
  textFormat,
  ...content,
});
