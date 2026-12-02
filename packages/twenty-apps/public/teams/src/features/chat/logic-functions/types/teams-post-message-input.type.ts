export type TeamsPostMessageInput = {
  workspaceMemberId?: string;
  conversationId?: string;
  messageText: string;
  messageFormat?: 'plain' | 'markdown';
};
