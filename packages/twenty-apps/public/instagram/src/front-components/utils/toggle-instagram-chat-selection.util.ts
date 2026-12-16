import { type InstagramSelectedChat } from 'src/types/instagram-selected-chat.type';

export const toggleInstagramChatSelection = ({
  selectedChats,
  chats,
}: {
  selectedChats: InstagramSelectedChat[];
  chats: InstagramSelectedChat[];
}): InstagramSelectedChat[] => {
  const toggledChatIds = new Set(chats.map((chat) => chat.id));

  return selectedChats.some((chat) => toggledChatIds.has(chat.id))
    ? selectedChats.filter((chat) => !toggledChatIds.has(chat.id))
    : [...selectedChats, ...chats];
};
