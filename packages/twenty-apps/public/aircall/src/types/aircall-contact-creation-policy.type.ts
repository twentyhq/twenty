import { type AIRCALL_CONTACT_CREATION_POLICY } from 'src/constants/aircall-contact-creation-policy.constant';

export type AircallContactCreationPolicy =
  (typeof AIRCALL_CONTACT_CREATION_POLICY)[keyof typeof AIRCALL_CONTACT_CREATION_POLICY];
