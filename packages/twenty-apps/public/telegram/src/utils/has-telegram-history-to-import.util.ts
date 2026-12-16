import { type TelegramSettings } from 'src/types/telegram-settings.type';

export const hasTelegramHistoryToImport = ({
  importPolicy,
  selectedChats,
}: Pick<TelegramSettings, 'importPolicy' | 'selectedChats'>): boolean =>
  importPolicy !== 'SELECTED' || selectedChats.length > 0;
