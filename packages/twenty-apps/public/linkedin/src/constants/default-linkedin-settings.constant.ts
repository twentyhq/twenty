import { type LinkedinSettings } from 'src/types/linkedin-settings.type';

export const DEFAULT_LINKEDIN_SETTINGS: LinkedinSettings = {
  importPolicy: 'SELECTED',
  selectedChats: [],
  contactAutoCreationPolicy: 'SENT',
  isNameMatchingEnabled: true,
};
