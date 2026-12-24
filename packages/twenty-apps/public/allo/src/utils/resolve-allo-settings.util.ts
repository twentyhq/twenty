import { isNonEmptyString } from '@sniptt/guards';

import {
  ALLO_APPLICATION_VARIABLE_KEYS,
  ALLO_CONTACT_CREATION_POLICY,
} from 'src/constants/allo-application-variables.constant';
import { type AlloContactCreationPolicy } from 'src/types/allo-contact-creation-policy.type';
import { type AlloSettings } from 'src/types/allo-settings.type';

const resolveContactCreationPolicy = (
  storedPolicy: string | undefined,
): AlloContactCreationPolicy => {
  switch (storedPolicy) {
    case ALLO_CONTACT_CREATION_POLICY.none:
    case ALLO_CONTACT_CREATION_POLICY.outbound:
    case ALLO_CONTACT_CREATION_POLICY.outboundAndInbound:
      return storedPolicy;
    default:
      if (isNonEmptyString(storedPolicy)) {
        console.warn(
          `[allo] Unknown contact creation policy "${storedPolicy}", using "${ALLO_CONTACT_CREATION_POLICY.outbound}"`,
        );
      }

      return ALLO_CONTACT_CREATION_POLICY.outbound;
  }
};

export const resolveAlloSettings = (
  valueByKey: Record<string, string | undefined>,
): AlloSettings => ({
  contactCreationPolicy: resolveContactCreationPolicy(
    valueByKey[ALLO_APPLICATION_VARIABLE_KEYS.contactCreationPolicy],
  ),
  isNameMatchingEnabled:
    valueByKey[ALLO_APPLICATION_VARIABLE_KEYS.isNameMatchingEnabled] !==
    'false',
  isContactSyncEnabled:
    valueByKey[ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled] === 'true',
});
