import { type MessengerSettings } from 'src/types/messenger-settings.type';

export const isMessengerChatSelected = ({
  settings,
  chatId,
}: {
  settings: Pick<MessengerSettings, 'importPolicy' | 'selectedChats'>;
  chatId: string;
}): boolean =>
  settings.importPolicy !== 'SELECTED' ||
  settings.selectedChats.some((chat) => chat.id === chatId);
