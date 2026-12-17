import { type MessengerContactAutoCreationPolicy } from 'src/types/messenger-contact-auto-creation-policy.type';
import { type MessengerImportPolicy } from 'src/types/messenger-import-policy.type';
import { type MessengerSelectedChat } from 'src/types/messenger-selected-chat.type';

export type MessengerSettings = {
  importPolicy: MessengerImportPolicy;
  selectedChats: MessengerSelectedChat[];
  contactAutoCreationPolicy: MessengerContactAutoCreationPolicy;
};
