import { type MessengerSelectedChat } from 'src/types/messenger-selected-chat.type';

export const getUnlistedSelectedMessengerChats = ({
  selectedChats,
  listedChatIds,
}: {
  selectedChats: MessengerSelectedChat[];
  listedChatIds: string[];
}): MessengerSelectedChat[] => {
  const listedChatIdSet = new Set(listedChatIds);

  return selectedChats.filter((chat) => !listedChatIdSet.has(chat.id));
};
