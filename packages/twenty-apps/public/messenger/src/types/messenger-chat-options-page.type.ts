import { type MessengerChatOption } from 'src/types/messenger-chat-option.type';

export type MessengerChatOptionsPage = {
  chats: MessengerChatOption[];
  hasMore: boolean;
};
