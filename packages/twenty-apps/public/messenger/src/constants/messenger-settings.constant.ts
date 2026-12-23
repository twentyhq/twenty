import { type MessengerSettings } from 'src/types/messenger-settings.type';

export const DEFAULT_MESSENGER_SETTINGS: MessengerSettings = {
  importPolicy: 'SELECTED',
  selectedChats: [],
  contactAutoCreationPolicy: 'SENT',
};

export const MESSENGER_SETTINGS_ROUTE_PATHS = {
  get: '/messenger/settings',
  update: '/messenger/settings/update',
  syncHistory: '/messenger/history/sync',
  listChats: '/messenger/chats',
} as const;

export const MESSENGER_CHAT_OPTIONS_MAX_COUNT = 200;

export const MESSENGER_CHAT_OPTIONS_PAGE_SIZE = 50;

export const MESSENGER_SELECTED_CHAT_NAME_MAX_LENGTH = 200;

export const MESSENGER_SELECTED_CHATS_MAX_COUNT = 200;
