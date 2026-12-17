export type GoogleChatMessageStepResult =
  | { success: true; messageName: string }
  | { success: false; error: string };
