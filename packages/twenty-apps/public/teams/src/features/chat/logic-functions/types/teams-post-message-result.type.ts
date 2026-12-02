export type TeamsPostMessageResult =
  | { success: true; messageId: string }
  | { success: false; error: string };
