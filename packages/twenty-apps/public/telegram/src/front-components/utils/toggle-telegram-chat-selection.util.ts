import { type TelegramSelectedChat } from 'src/types/telegram-selected-chat.type';

export const toggleTelegramChatSelection = ({
  selectedChats,
  chats,
}: {
  selectedChats: TelegramSelectedChat[];
  chats: TelegramSelectedChat[];
}): TelegramSelectedChat[] => {
  const toggledChatIds = new Set(chats.map((chat) => chat.id));

  return selectedChats.some((chat) => toggledChatIds.has(chat.id))
    ? selectedChats.filter((chat) => !toggledChatIds.has(chat.id))
    : [...selectedChats, ...chats];
};
