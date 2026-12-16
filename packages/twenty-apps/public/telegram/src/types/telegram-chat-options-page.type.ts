import { type TelegramChatOption } from 'src/types/telegram-chat-option.type';

export type TelegramChatOptionsPage = {
  chats: TelegramChatOption[];
  hasMore: boolean;
};
