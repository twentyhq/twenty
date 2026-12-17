import { type InstagramSelectedChat } from 'src/types/instagram-selected-chat.type';

export const getUnlistedSelectedInstagramChats = ({
  selectedChats,
  listedChatIds,
}: {
  selectedChats: InstagramSelectedChat[];
  listedChatIds: string[];
}): InstagramSelectedChat[] => {
  const listedChatIdSet = new Set(listedChatIds);

  return selectedChats.filter((chat) => !listedChatIdSet.has(chat.id));
};
