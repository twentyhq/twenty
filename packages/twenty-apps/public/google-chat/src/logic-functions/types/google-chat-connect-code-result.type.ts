export type GoogleChatConnectCodeResult =
  | { success: true; code: string; expiresAtMs: number }
  | { success: false; error: string };
