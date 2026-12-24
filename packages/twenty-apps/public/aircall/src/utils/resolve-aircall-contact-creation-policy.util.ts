import { AIRCALL_CONTACT_CREATION_POLICY } from 'src/constants/aircall-contact-creation-policy.constant';
import { type AircallContactCreationPolicy } from 'src/types/aircall-contact-creation-policy.type';

export const resolveAircallContactCreationPolicy = (
  storedPolicy: string | undefined,
): AircallContactCreationPolicy =>
  Object.values(AIRCALL_CONTACT_CREATION_POLICY).find(
    (policy) => policy === storedPolicy,
  ) ?? AIRCALL_CONTACT_CREATION_POLICY.outbound;
