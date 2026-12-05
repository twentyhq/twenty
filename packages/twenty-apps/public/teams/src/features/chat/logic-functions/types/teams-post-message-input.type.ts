export type TeamsPostMessageInput = {
  workspaceMemberId: string;
  messageText: string;
  messageFormat?: 'plain' | 'markdown';
  suggestedReply1?: string;
  suggestedReply2?: string;
  suggestedReply3?: string;
};
