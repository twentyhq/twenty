export type TeamsPostMessageInput = {
  workspaceMemberId: string;
  messageText: string;
  messageFormat?: 'plain' | 'markdown';
  suggestedReplies?: string;
};
