import { type InstagramSettings } from 'src/types/instagram-settings.type';

export const DEFAULT_INSTAGRAM_SETTINGS: InstagramSettings = {
  importPolicy: 'SELECTED',
  selectedChats: [],
  contactAutoCreationPolicy: 'SENT',
};

export const INSTAGRAM_SETTINGS_ROUTE_PATHS = {
  get: '/instagram/settings',
  update: '/instagram/settings/update',
  syncHistory: '/instagram/history/sync',
  listChats: '/instagram/chats',
} as const;

export const INSTAGRAM_CHAT_OPTIONS_MAX_COUNT = 200;

export const INSTAGRAM_CHAT_OPTIONS_PAGE_SIZE = 50;

export const INSTAGRAM_SELECTED_CHAT_NAME_MAX_LENGTH = 200;

export const INSTAGRAM_SELECTED_CHATS_MAX_COUNT = 200;
