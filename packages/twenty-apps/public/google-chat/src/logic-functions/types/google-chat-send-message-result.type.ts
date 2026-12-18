export type GoogleChatSendMessageResult =
  | {
      success: true;
      spaceName: string;
      messageName: string | undefined;
      threadName: string | undefined;
    }
  | { success: false; error: string };
