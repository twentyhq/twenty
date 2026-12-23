import {
  ALLO_APPLICATION_VARIABLE_KEYS,
  ALLO_CONTACT_CREATION_POLICY,
} from 'src/constants/allo-application-variables.constant';
import { type AlloSettings } from 'src/types/allo-settings.type';

export const resolveAlloSettings = (
  valueByKey: Record<string, string | undefined>,
): AlloSettings => ({
  contactCreationPolicy:
    Object.values(ALLO_CONTACT_CREATION_POLICY).find(
      (policy) =>
        policy ===
        valueByKey[ALLO_APPLICATION_VARIABLE_KEYS.contactCreationPolicy],
    ) ?? ALLO_CONTACT_CREATION_POLICY.outbound,
  isNameMatchingEnabled:
    valueByKey[ALLO_APPLICATION_VARIABLE_KEYS.nameMatchingEnabled] !== 'false',
});
