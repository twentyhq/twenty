import { type TelegramSelectedChat } from 'src/types/telegram-selected-chat.type';

export const getUnlistedSelectedTelegramChats = ({
  selectedChats,
  listedChatIds,
}: {
  selectedChats: TelegramSelectedChat[];
  listedChatIds: string[];
}): TelegramSelectedChat[] => {
  const listedChatIdSet = new Set(listedChatIds);

  return selectedChats.filter((chat) => !listedChatIdSet.has(chat.id));
};
