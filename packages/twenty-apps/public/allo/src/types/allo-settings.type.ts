import { type AlloContactCreationPolicy } from 'src/types/allo-contact-creation-policy.type';

export type AlloSettings = {
  contactCreationPolicy: AlloContactCreationPolicy;
  isNameMatchingEnabled: boolean;
  isContactSyncEnabled: boolean;
};
