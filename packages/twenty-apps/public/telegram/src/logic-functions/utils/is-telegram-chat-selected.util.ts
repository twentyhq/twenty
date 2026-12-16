import { type TelegramSettings } from 'src/types/telegram-settings.type';

export const isTelegramChatSelected = ({
  settings,
  chatId,
}: {
  settings: Pick<TelegramSettings, 'importPolicy' | 'selectedChats'>;
  chatId: string;
}): boolean =>
  settings.importPolicy !== 'SELECTED' ||
  settings.selectedChats.some((chat) => chat.id === chatId);
