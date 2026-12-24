import { type ALLO_CONTACT_CREATION_POLICY } from 'src/constants/allo-application-variables.constant';

export type AlloContactCreationPolicy =
  (typeof ALLO_CONTACT_CREATION_POLICY)[keyof typeof ALLO_CONTACT_CREATION_POLICY];
