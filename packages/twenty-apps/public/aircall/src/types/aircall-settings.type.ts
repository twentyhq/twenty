import { type AircallContactCreationPolicy } from 'src/types/aircall-contact-creation-policy.type';

export type AircallSettings = {
  contactCreationPolicy: AircallContactCreationPolicy;
  isNameMatchingEnabled: boolean;
};
