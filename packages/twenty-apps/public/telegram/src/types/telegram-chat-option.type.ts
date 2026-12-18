export type TelegramChatOption = {
  id: string;
  // Telegram can keep several chats with one person, shown as one conversation
  chatIds: string[];
  name: string;
  isGroup: boolean;
  lastMessageAt?: string;
};
