import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { AIRCALL_CONTACT_CREATION_POLICY } from 'src/constants/aircall-contact-creation-policy.constant';
import { type AircallContactCreationPolicy } from 'src/types/aircall-contact-creation-policy.type';

export const resolveAircallContactCreationPolicy = (
  storedPolicy: string | undefined,
): AircallContactCreationPolicy => {
  const knownPolicy = Object.values(AIRCALL_CONTACT_CREATION_POLICY).find(
    (policy) => policy === storedPolicy,
  );

  if (!isDefined(knownPolicy) && isNonEmptyString(storedPolicy)) {
    console.warn(
      `[aircall] Unknown contact creation policy "${storedPolicy}", using "${AIRCALL_CONTACT_CREATION_POLICY.outbound}"`,
    );
  }

  return knownPolicy ?? AIRCALL_CONTACT_CREATION_POLICY.outbound;
};
