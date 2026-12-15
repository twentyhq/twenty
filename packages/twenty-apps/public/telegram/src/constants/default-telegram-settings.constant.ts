import { type TelegramSettings } from 'src/types/telegram-settings.type';

export const DEFAULT_TELEGRAM_SETTINGS: TelegramSettings = {
  importPolicy: 'SELECTED',
  selectedChats: [],
  contactAutoCreationPolicy: 'SENT',
};
