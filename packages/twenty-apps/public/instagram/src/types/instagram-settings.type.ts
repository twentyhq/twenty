import { type InstagramContactAutoCreationPolicy } from 'src/types/instagram-contact-auto-creation-policy.type';
import { type InstagramImportPolicy } from 'src/types/instagram-import-policy.type';
import { type InstagramSelectedChat } from 'src/types/instagram-selected-chat.type';

export type InstagramSettings = {
  importPolicy: InstagramImportPolicy;
  selectedChats: InstagramSelectedChat[];
  contactAutoCreationPolicy: InstagramContactAutoCreationPolicy;
};
