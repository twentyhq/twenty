import { type TelegramContactAutoCreationPolicy } from 'src/types/telegram-contact-auto-creation-policy.type';
import { type TelegramImportPolicy } from 'src/types/telegram-import-policy.type';
import { type TelegramSelectedChat } from 'src/types/telegram-selected-chat.type';

export type TelegramSettings = {
  importPolicy: TelegramImportPolicy;
  selectedChats: TelegramSelectedChat[];
  contactAutoCreationPolicy: TelegramContactAutoCreationPolicy;
};
