import { type MessengerSelectedChat } from 'src/types/messenger-selected-chat.type';

export const toggleMessengerChatSelection = ({
  selectedChats,
  chats,
}: {
  selectedChats: MessengerSelectedChat[];
  chats: MessengerSelectedChat[];
}): MessengerSelectedChat[] => {
  const toggledChatIds = new Set(chats.map((chat) => chat.id));

  return selectedChats.some((chat) => toggledChatIds.has(chat.id))
    ? selectedChats.filter((chat) => !toggledChatIds.has(chat.id))
    : [...selectedChats, ...chats];
};
