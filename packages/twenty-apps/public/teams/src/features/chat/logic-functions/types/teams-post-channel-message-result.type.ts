export type TeamsPostChannelMessageResult =
  | { success: true; messageId: string; conversationId: string }
  | { success: false; error: string };
