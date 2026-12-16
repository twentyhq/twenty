import { type InstagramSettings } from 'src/types/instagram-settings.type';

export const isInstagramChatSelected = ({
  settings,
  chatId,
}: {
  settings: Pick<InstagramSettings, 'importPolicy' | 'selectedChats'>;
  chatId: string;
}): boolean =>
  settings.importPolicy !== 'SELECTED' ||
  settings.selectedChats.some((chat) => chat.id === chatId);
